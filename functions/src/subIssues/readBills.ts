import { chunk } from "lodash"
import { db } from "../firebase"
import {
  addProposals,
  Apart,
  asRecorded,
  followVersions,
  hasSavedProposals,
  readPicks,
  savedProposals,
  ThreadBill
} from "../shared"

/** A bill's id as MAPLE writes it; anything else is not asked for. */
const BILL_ID = /^[A-Za-z0-9]+$/

/** What is read of a bill, which leaves out its text. */
const FIELDS = ["content.Title", "history", "proposal", "apart", "subIssues"]

const toThreadBill = (doc: FirebaseFirestore.DocumentSnapshot): ThreadBill => {
  const history = (doc.get("history") ?? []) as {
    Action?: string
    Branch?: string
    Date?: string | null
  }[]
  return {
    id: doc.id,
    title: String(doc.get("content.Title") ?? "").trim(),
    actions: history.map(line => line.Action ?? ""),
    branches: history.map(line => line.Branch ?? ""),
    dates: history.map(line => line.Date ?? null),
    lastDate: history[history.length - 1]?.Date ?? null,
    proposal: doc.get("proposal") ?? null,
    apart: doc.get("apart") ?? null,
    picked: readPicks(doc.get("subIssues"))
  }
}

/** Bills by id, each with its title and the actions on it. A bill MAPLE has no
 * copy of is left out. */
const toBills = async (
  court: number,
  docs: FirebaseFirestore.DocumentSnapshot[]
) => {
  const bills = new Map(
    docs.flatMap(doc =>
      doc.exists ? [[doc.id, toThreadBill(doc)] as const] : []
    )
  )
  await addProposals(court, bills.values())
  return bills
}

const readBills = async (court: number, ids: string[]) => {
  const docs: FirebaseFirestore.DocumentSnapshot[] = []
  for (const group of chunk(
    ids.filter(id => BILL_ID.test(id)),
    100
  ))
    docs.push(
      ...(await db.getAll(
        ...group.map(id => db.doc(`generalCourts/${court}/bills/${id}`)),
        { fieldMask: FIELDS }
      ))
    )
  return toBills(court, docs)
}

/** How many values Firestore takes for one "in". */
const MOST_IN = 30

const readByTitle = async (court: number, titles: string[]) => {
  const found = await Promise.all(
    chunk(titles.flatMap(asRecorded), MOST_IN).map(some =>
      db
        .collection(`generalCourts/${court}/bills`)
        .where("content.Title", "in", some)
        .select(...FIELDS)
        .get()
    )
  )
  return toBills(
    court,
    found.flatMap(({ docs }) => docs)
  )
}

/** Some bills with the rest of their proposals and every version before and
 * after them, as the pages read them (components/issues/histories.ts). */
export const readWithLater = (court: number, ids: string[]) =>
  followVersions(ids, {
    byId: ids => readBills(court, ids),
    byTitle: titles => readByTitle(court, titles)
  })

/** The pairs among some bills that AI or a person told apart: saved with the
 * code for a session whose proposals are, and on the bills for a later one. */
export const readApart = async (
  court: number,
  bills: ReadonlyMap<string, ThreadBill>
): Promise<readonly Apart[]> =>
  hasSavedProposals(court)
    ? (await savedProposals(court)).apart
    : [...bills.values()].flatMap(({ id, apart }) =>
        (apart ?? []).map(({ bill, ...told }) => ({
          ...told,
          bills: [id, bill] as const
        }))
      )
