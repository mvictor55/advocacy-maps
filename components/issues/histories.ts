import { chunk } from "lodash"
import { app } from "../firebase"
import { addBallotRecords } from "./petition"
import {
  addProposals,
  aliveAs,
  asRecorded,
  followVersions,
  lastDone,
  localApproval,
  readPicks,
  setAsideBy,
  ThreadBill
} from "../../functions/src/shared"

/**
 * The titles and histories of many bills, read a few hundred at a time.
 *
 * The catalog counts the bill numbers its hearings' bills moved to, which
 * takes the history of every bill heard in a session. The Firestore SDK reads
 * whole documents, each with its bill's full text, so these are read through
 * Firestore's REST API, which returns only the fields asked for. Like the
 * SDK, it answers without a sign-in wherever the bills are public.
 */

const FIELDS = [
  "id",
  "content.Title",
  // How it came in, and what kind of document it is (homeRule.ts).
  "content.Pinslip",
  "content.LegislationTypeName",
  "history",
  "testimonyCount",
  "cosignCount",
  "city",
  "currentCommittee.id",
  "proposal",
  "apart",
  // What AI picked, and not its reasons.
  "subIssues.kind",
  "subIssues.picks"
]

/** Bills to a request, and requests in flight at once. */
const BATCH = 200
const AT_ONCE = 8

/** A field as the REST API writes it; only the kinds read here. */
export type Value = {
  stringValue?: string
  /** A whole number, which the API writes as a string. */
  integerValue?: string
  timestampValue?: string
  booleanValue?: boolean
  mapValue?: { fields?: Fields }
  arrayValue?: { values?: Value[] }
}
export type Fields = Record<string, Value | undefined>

/** A bill's document as the REST API returns it. */
export type RestDocument = { name: string; fields?: Fields }

/** One answer of a batch: the document, or nothing for a bill MAPLE has no
 * copy of. */
type Read = { found?: RestDocument }

/** Where the documents are, as a web address and as the path the API names
 * them by. The emulator is used where the SDK uses it (firebase.ts). */
export function database() {
  const emulated =
    process.env.NODE_ENV !== "production" &&
    ["1", "true"].includes(process.env.NEXT_PUBLIC_USE_EMULATOR ?? "")
  const host =
    process.env.SERVER_EMULATOR_HOST ??
    process.env.NEXT_PUBLIC_EMULATOR_HOST ??
    "127.0.0.1"
  const origin = emulated
    ? `http://${host}:8080`
    : "https://firestore.googleapis.com"
  const project = (app.options as { projectId?: string }).projectId
  const path = `projects/${project}/databases/(default)/documents`
  return { url: `${origin}/v1/${path}`, path }
}

/** A field as it is in the database; null for one that isn't there. */
const plain = (value: Value | undefined): unknown =>
  value?.mapValue
    ? Object.fromEntries(
        Object.entries(value.mapValue.fields ?? {}).map(([name, field]) => [
          name,
          plain(field)
        ])
      )
    : value?.arrayValue
    ? (value.arrayValue.values ?? []).map(plain)
    : value?.integerValue
    ? Number(value.integerValue)
    : value?.booleanValue ?? value?.stringValue ?? null

/** A bill as threads read it, from its document. */
export function toThreadBill(doc: RestDocument): ThreadBill {
  const history = doc.fields?.history?.arrayValue?.values ?? []
  const field = (entry: Value | undefined, name: string) =>
    entry?.mapValue?.fields?.[name]?.stringValue
  return {
    id: doc.fields?.id?.stringValue ?? doc.name.split("/").pop()!,
    title: (field(doc.fields?.content, "Title") ?? "").trim(),
    actions: history.map(entry => field(entry, "Action") ?? ""),
    lastDate: field(history[history.length - 1], "Date") ?? null,
    dates: history.map(entry => field(entry, "Date") ?? null),
    branches: history.map(entry => field(entry, "Branch") ?? ""),
    testimony: Number(doc.fields?.testimonyCount?.integerValue ?? 0),
    cosigns: Number(doc.fields?.cosignCount?.integerValue ?? 0),
    city: doc.fields?.city?.stringValue ?? null,
    committee: field(doc.fields?.currentCommittee, "id") ?? null,
    approval: localApproval({
      type: field(doc.fields?.content, "LegislationTypeName"),
      pinslip: field(doc.fields?.content, "Pinslip")
    }),
    proposal:
      doc.fields?.proposal?.arrayValue?.values?.flatMap(
        value => value.stringValue ?? []
      ) ?? null,
    apart: plain(doc.fields?.apart) as ThreadBill["apart"],
    picked: readPicks(plain(doc.fields?.subIssues))
  }
}

/** A bill's id as MAPLE writes it; anything else is not asked for. */
const BILL_ID = /^[A-Za-z0-9]+$/

/** The bills of a session by id, each with its title and history. A bill
 * MAPLE has no copy of is left out. */
export async function readHistories(
  court: number,
  ids: string[],
  fieldPaths: string[] = FIELDS
): Promise<Map<string, ThreadBill>> {
  const { url, path } = database()
  const batches = chunk(
    Array.from(new Set(ids)).filter(id => BILL_ID.test(id)),
    BATCH
  )
  const bills = new Map<string, ThreadBill>()
  for (const group of chunk(batches, AT_ONCE)) {
    const answers = await Promise.all(
      group.map(async batch => {
        const res = await fetch(`${url}:batchGet`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            documents: batch.map(
              id => `${path}/generalCourts/${court}/bills/${id}`
            ),
            mask: { fieldPaths }
          })
        })
        if (!res.ok) throw Error(`Reading bill histories: ${res.status}`)
        return (await res.json()) as Read[]
      })
    )
    for (const { found } of answers.flat()) {
      if (!found) continue
      const bill = toThreadBill(found)
      bills.set(bill.id, bill)
    }
  }
  await Promise.all([
    addBallotRecords(court, bills.values()),
    addProposals(court, bills.values())
  ])
  return bills
}

/** The bills of a session by id, with their titles alone: for many bills of
 * which nothing else is asked. */
export const readTitles = (court: number, ids: string[]) =>
  readHistories(court, ids, ["id", "content.Title"])

/** The bills of a session a query finds, with the fields threads read. */
async function queryBills(
  court: number,
  query: { where: object; limit: number }
): Promise<Map<string, ThreadBill>> {
  const { url } = database()
  const res = await fetch(`${url}/generalCourts/${court}:runQuery`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: "bills" }],
        select: { fields: FIELDS.map(fieldPath => ({ fieldPath })) },
        ...query
      }
    })
  })
  if (!res.ok) throw Error(`Finding bills: ${res.status}`)
  const answers = (await res.json()) as { document?: RestDocument }[]
  const bills = answers.flatMap(({ document }) =>
    document ? [toThreadBill(document)] : []
  )
  await addProposals(court, bills)
  return new Map(bills.map(bill => [bill.id, bill]))
}

/** More bills than a committee is sent in a session; a guard, not a limit. */
const MAX_IN_COMMITTEE = 2000

/**
 * The bills some committees have before them now, each with its title and
 * history. The Legislature sends a bill to a committee within weeks of its
 * filing and the hearing can be a year off, so early in a session this is
 * nearly every bill there is.
 */
export async function readInCommittee(
  court: number,
  committees: readonly string[]
): Promise<Map<string, ThreadBill>> {
  if (committees.length === 0) return new Map()
  return queryBills(court, {
    where: {
      fieldFilter: {
        field: { fieldPath: "currentCommittee.id" },
        op: "IN",
        value: {
          arrayValue: {
            values: committees.map(code => ({ stringValue: code }))
          }
        }
      }
    },
    limit: MAX_IN_COMMITTEE
  })
}

/**
 * How many of a session's bills a committee has now, counted no further than
 * `upTo`: enough to tell a session that has barely begun from one under way
 * (opening.ts), without reading a bill.
 */
export async function countInCommittee(
  court: number,
  upTo: number
): Promise<number> {
  const { url } = database()
  const res = await fetch(`${url}/generalCourts/${court}:runAggregationQuery`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      structuredAggregationQuery: {
        structuredQuery: {
          from: [{ collectionId: "bills" }],
          // Any committee: a bill no committee has yet has no code here.
          where: {
            fieldFilter: {
              field: { fieldPath: "currentCommittee.id" },
              op: "GREATER_THAN",
              value: { stringValue: "" }
            }
          }
        },
        aggregations: [{ alias: "bills", count: { upTo: String(upTo) } }]
      }
    })
  })
  if (!res.ok) throw Error(`Counting bills in committee: ${res.status}`)
  const answers = (await res.json()) as {
    result?: { aggregateFields?: Fields }
  }[]
  const count = answers.find(a => a.result)?.result?.aggregateFields?.bills
    ?.integerValue
  // No count is no answer, which is not the same as none.
  if (count === undefined) throw Error("Counting bills in committee: no count")
  return Number(count)
}

/** How many values Firestore takes for one "IN". */
const MOST_IN = 30

/** More bills than have any title: a guard, not a limit. */
const MAX_WITH_TITLES = 2000

/** The bills of a session with one of some titles, each with its history. */
async function readByTitle(
  court: number,
  titles: string[]
): Promise<Map<string, ThreadBill>> {
  const found = await Promise.all(
    chunk(titles.flatMap(asRecorded), MOST_IN).map(some =>
      queryBills(court, {
        where: {
          fieldFilter: {
            field: { fieldPath: "content.Title" },
            op: "IN",
            value: {
              arrayValue: {
                values: some.map(title => ({ stringValue: title }))
              }
            }
          }
        },
        limit: MAX_WITH_TITLES
      })
    )
  )
  return new Map(found.flatMap(bills => [...bills]))
}

/**
 * Some bills with the rest of their proposals and every version before and
 * after them, read a step at a time (functions/src/shared/proposals). A bill
 * MAPLE has no copy of is skipped.
 */
export const readWithLater = (
  court: number,
  ids: string[],
  /** Bills already read, whose proposals are to be followed too. */
  known: Map<string, ThreadBill> = new Map()
): Promise<Map<string, ThreadBill>> =>
  followVersions(ids, {
    byId: ids => readHistories(court, ids),
    byTitle: titles => readByTitle(court, titles),
    known
  })

/**
 * Of some bills, those that were set aside while their proposal goes on as
 * another bill, each with that one (functions/src/shared/aliveAs.ts). `bills`
 * are the ones asked about, with the actions the page has read.
 */
export async function readAliveAs(
  court: number,
  bills: { id: string; actions: string[] }[]
): Promise<Map<string, string>> {
  const aside = bills.flatMap(({ id, actions }) =>
    setAsideBy(lastDone(actions)) ? [id] : []
  )
  return aside.length === 0
    ? new Map()
    : aliveAs(aside, await readWithLater(court, aside))
}

/** Documents by path with some of their fields. */
export async function readFields(paths: string[], fieldPaths: string[]) {
  const { url, path } = database()
  const answers = await Promise.all(
    chunk(Array.from(new Set(paths)), BATCH).map(async batch => {
      const res = await fetch(`${url}:batchGet`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documents: batch.map(each => `${path}/${each}`),
          mask: { fieldPaths }
        })
      })
      if (!res.ok) throw Error(`Reading documents: ${res.status}`)
      return (await res.json()) as Read[]
    })
  )
  return answers.flat().flatMap(({ found }) => (found ? [found] : []))
}
