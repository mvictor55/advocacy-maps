import { BillHistory } from "../bills/types"
import { db, DocumentData } from "../firebase"
import { aliveAs, ThreadBill } from "../shared"
import { readWithLater } from "../subIssues/readBills"
import {
  addedLines,
  numbersNamed,
  plainAction,
  readChange
} from "./billChanges"
import { BillChangeNews } from "./types"

/** A bill's id as MAPLE writes it; anything else is not asked for. */
const BILL_ID = /^[A-Za-z0-9]+$/

const asBill = (id: string, data: DocumentData): ThreadBill => ({
  id,
  title: String(data.content?.Title ?? "").trim(),
  actions: ((data.history ?? []) as BillHistory).map(line =>
    plainAction(line.Action ?? "")
  ),
  branches: ((data.history ?? []) as BillHistory).map(line => line.Branch),
  lastDate: ((data.history ?? []) as BillHistory).slice(-1)[0]?.Date ?? null
})

/** The bills of these numbers that MAPLE has, with their titles and the
 * actions on them. A bill's text is not read. */
const readBills = async (court: string, ids: string[]) => {
  const asked = ids.filter(id => BILL_ID.test(id)).slice(0, 10)
  if (asked.length === 0) return []
  const docs = await db.getAll(
    ...asked.map(id => db.doc(`generalCourts/${court}/bills/${id}`)),
    { fieldMask: ["content.Title", "history"] }
  )
  return docs.flatMap((doc, i) =>
    doc.exists ? [asBill(asked[i], doc.data() ?? {})] : []
  )
}

/**
 * What a committee did with a bill, by the lines just added to its history
 * (billChanges.ts), or null where they say nothing of the kind. The people
 * who follow the bill are told it in plain words, and told it even where the
 * same day's lines end with another.
 *
 * Only what the Legislature adds to a history MAPLE already had is news. A
 * history read for the first time, or again after a day it could not be read
 * (it is written empty then), is not, and neither is one whose lines were
 * only reworded, or a line dated long ago.
 */
export async function changeOf(
  court: string,
  billId: string,
  before: DocumentData,
  after: DocumentData,
  now: Date
): Promise<BillChangeNews | null> {
  const had = (before.history ?? []) as BillHistory
  const has = (after.history ?? []) as BillHistory
  if (had.length === 0 || has.length <= had.length) return null
  const added = addedLines(had, has)
  const bill = asBill(billId, after)
  if (!readChange(bill, added, now)) return null
  // The bills it was sent on to, to tell a study order from a new number.
  const named = await readBills(court, numbersNamed(bill, added))
  const change = readChange(bill, added, now, named)
  if (!change) return null
  const { kind, action, branch, newBillId } = change
  return {
    kind,
    action,
    branch,
    newBillId,
    newBillTitle: named.find(other => other.id === newBillId)?.title || null,
    ...((kind === "study" || kind === "adverse") && {
      aliveAs: await aliveElsewhere(court, bill).catch(error => {
        // Unread, followers are still told of the bill itself.
        console.error(`Could not read the proposal of ${billId}`, error)
        return null
      })
    })
  }
}

/** The bill that a bill's proposal goes on as, now that this one was set
 * aside, or null where that was the end of it (shared/aliveAs.ts). */
async function aliveElsewhere(
  court: string,
  bill: ThreadBill
): Promise<string | null> {
  const known = await readWithLater(Number(court), [bill.id])
  // As it is now, which the database may not say yet.
  known.set(bill.id, { ...known.get(bill.id), ...bill })
  return aliveAs([bill.id], known).get(bill.id) ?? null
}
