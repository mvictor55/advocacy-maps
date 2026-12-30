import { chunk } from "lodash"
import { app } from "../firebase"
import { addBallotRecords } from "./petition"
import {
  aliveAs,
  filedTitleKey,
  lastDone,
  setAsideBy,
  titleSpellings
} from "../../functions/src/shared"
import { ThreadBill, unknownRefs } from "./threads"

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
  "history",
  "testimonyCount",
  "cosignCount",
  "city",
  "currentCommittee.id"
]

/** Bills to a request, and requests in flight at once. */
const BATCH = 200
const AT_ONCE = 8

/** How many times lineage is followed on to bills not yet read: enough for a
 * bill redrafted in committee, again in Ways and Means and again on the
 * floor (loadHearing.ts follows a hearing's as far). */
const MAX_STEPS = 5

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
    committee: field(doc.fields?.currentCommittee, "id") ?? null
  }
}

/** A bill's id as MAPLE writes it; anything else is not asked for. */
const BILL_ID = /^[A-Za-z0-9]+$/

/** Some fields of the bills of a session, by id, a few hundred at a time. A
 * bill MAPLE has no copy of is left out. */
export async function readBillFields(
  court: number,
  ids: string[],
  fieldPaths: string[]
): Promise<RestDocument[]> {
  const { url, path } = database()
  const batches = chunk(
    Array.from(new Set(ids)).filter(id => BILL_ID.test(id)),
    BATCH
  )
  const documents: RestDocument[] = []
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
    documents.push(...answers.flat().flatMap(({ found }) => found ?? []))
  }
  return documents
}

/** The bills of a session by id, each with its title and history. A bill
 * MAPLE has no copy of is left out. */
export async function readHistories(
  court: number,
  ids: string[],
  fieldPaths: string[] = FIELDS
): Promise<Map<string, ThreadBill>> {
  const bills = new Map<string, ThreadBill>()
  for (const document of await readBillFields(court, ids, fieldPaths)) {
    const bill = toThreadBill(document)
    bills.set(bill.id, bill)
  }
  await addBallotRecords(court, bills.values())
  return bills
}

/** The bills of a session by id, with their titles alone: for many bills of
 * which nothing else is asked. */
export const readTitles = (court: number, ids: string[]) =>
  readHistories(court, ids, ["id", "content.Title"])

/** The bills of a session under one title, each with its history. The record
 * writes a title now and then with a space or a period after it, so every
 * title that begins the same is read and the caller compares them. */
export async function readTitled(
  court: number,
  title: string
): Promise<Map<string, ThreadBill>> {
  const field = { fieldPath: "content.Title" }
  const where = (op: string, stringValue: string) => ({
    fieldFilter: { field, op, value: { stringValue } }
  })
  return queryBills(court, {
    where: {
      compositeFilter: {
        op: "AND",
        filters: [
          where("GREATER_THAN_OR_EQUAL", title),
          where("LESS_THAN", `${title}\uf8ff`)
        ]
      }
    },
    limit: MAX_TITLED
  })
}

/** More bills than have one title; a guard, not a limit. */
const MAX_TITLED = 50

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
  return new Map(
    answers.flatMap(({ document }) => {
      if (!document) return []
      const bill = toThreadBill(document)
      return [[bill.id, bill] as const]
    })
  )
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

/**
 * The heard bills and the bills their lineage leads to, read a step at a
 * time (threads.ts). A bill MAPLE has no copy of is skipped; whatever names
 * it still counts it, by number.
 */
export async function readWithLater(
  court: number,
  heard: string[],
  /** Bills already read, whose lineage is to be followed too. */
  read: Map<string, ThreadBill> = new Map()
): Promise<Map<string, ThreadBill>> {
  const known = new Map(read)
  const unread = heard.filter(id => !read.has(id))
  for (const [id, bill] of await readHistories(court, unread))
    known.set(id, bill)
  const tried = new Set([...heard, ...read.keys()])
  for (let step = 0; step < MAX_STEPS; step++) {
    const next = unknownRefs(known).filter(id => !tried.has(id))
    if (next.length === 0) break
    next.forEach(id => tried.add(id))
    for (const [id, bill] of await readHistories(court, next))
      known.set(id, bill)
  }
  return known
}

/** The most values the API's IN takes, in whole titles. */
const TITLES_AT_ONCE = 10

/** The bills of a session filed under any of some titles. */
export async function readFiledAs(court: number, titles: string[]) {
  const found = await Promise.all(
    chunk(Array.from(new Set(titles)), TITLES_AT_ONCE).map(some =>
      queryBills(court, {
        where: {
          fieldFilter: {
            field: { fieldPath: "content.Title" },
            op: "IN",
            value: {
              arrayValue: {
                values: some
                  .flatMap(titleSpellings)
                  .map(stringValue => ({ stringValue }))
              }
            }
          }
        },
        limit: MAX_TITLED * some.length
      })
    )
  )
  return new Map(found.flatMap(bills => [...bills]))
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

/** The hearings some bills were at, by the ids on their records. */
const readHearingIds = async (court: number, ids: string[]) =>
  (
    await readFields(
      ids.map(id => `generalCourts/${court}/bills/${id}`),
      ["hearingIds"]
    )
  ).flatMap(doc =>
    (doc.fields?.hearingIds?.arrayValue?.values ?? []).flatMap(
      value => value.stringValue ?? []
    )
  )

/** The bills on some hearings' agendas, with their titles there. */
const readAgendas = async (court: number, hearings: string[]) =>
  (
    await readFields(
      hearings.map(id => `events/${id}`),
      ["content.HearingAgendas"]
    )
  ).flatMap(doc =>
    (
      doc.fields?.content?.mapValue?.fields?.HearingAgendas?.arrayValue
        ?.values ?? []
    )
      .flatMap(
        agenda =>
          agenda.mapValue?.fields?.DocumentsInAgenda?.arrayValue?.values ?? []
      )
      .flatMap(value => {
        const bill = value.mapValue?.fields
        const id = bill?.BillNumber?.stringValue?.trim()
        const of = Number(bill?.GeneralCourtNumber?.integerValue)
        return id && of === court
          ? [{ id, title: bill?.Title?.stringValue ?? "" }]
          : []
      })
  )

/** Some bills with the ones filed under their titles and what the records of
 * all of them lead to: what tells the proposal each is a number of
 * (functions/src/shared/aliveAs.ts). */
export async function readWithProposals(
  court: number,
  bills: { id: string; title: string }[]
): Promise<Map<string, ThreadBill>> {
  const ids = bills.map(bill => bill.id)
  const [titled, own] = await Promise.all([
    readFiledAs(
      court,
      bills.map(bill => bill.title.trim())
    ),
    readHearingIds(court, ids).then(hearings => readAgendas(court, hearings))
  ])
  // The House and Senate can write one title differently. The agendas of the
  // hearings these bills were at have both.
  const keys = new Set(bills.map(bill => filedTitleKey(bill.title)))
  const together = own.flatMap(({ id, title }) =>
    keys.has(filedTitleKey(title)) && !titled.has(id) ? [id] : []
  )
  return readWithLater(court, [...ids, ...together], titled)
}

/**
 * Of some bills, those that were set aside while their proposal goes on under
 * another number, each with that number (functions/src/shared/aliveAs.ts).
 * `bills` are the ones asked about, as far as the page has read them.
 */
export async function readAliveAs(
  court: number,
  bills: { id: string; title: string; actions: string[] }[]
): Promise<Map<string, string>> {
  const aside = bills.filter(
    ({ title, actions }) => title && setAsideBy(lastDone(actions))
  )
  if (aside.length === 0) return new Map()
  return aliveAs(
    aside.map(bill => bill.id),
    await readWithProposals(court, aside)
  )
}
