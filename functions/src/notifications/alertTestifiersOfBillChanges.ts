import { onDocumentWritten } from "firebase-functions/v2/firestore"
import { chunk } from "lodash"
import { BillHistory } from "../bills/types"
import { createdUnlessExists } from "../common"
import { billChangeAlertsEnabled } from "../environment"
import { db, DocumentData, Timestamp } from "../firebase"
import { ThreadBill } from "../shared"
import {
  addedLines,
  changeKey,
  numbersNamed,
  plainAction,
  readChange
} from "./billChanges"
import { BillChangeNotificationFields } from "./types"

/**
 * Tells the people with published testimony on a bill when a committee
 * changes it: the bill is carried on by a new number, or is reported
 * favorably, adversely or to a study (billChanges.ts). One notice each, in
 * their notifications; the email digests report it to those who get them
 * (deliverNotifications.ts).
 *
 * - Someone who follows the bill is left out: they have its news already.
 * - Only what the Legislature adds to a bill's history from now on is news.
 *   A bill MAPLE reads for the first time, or whose history comes back after
 *   a day it could not be read, tells nobody anything, and neither does a
 *   line dated long ago. So nothing is sent for what happened before the
 *   switch was turned on.
 * - A change is written under its own name in each person's notifications,
 *   so one told once is not told again, however often the bill is written.
 *
 * It runs only where the server-side switch is on (environment.ts). Off, it
 * reads and writes nothing.
 */
export const alertTestifiersOfBillChanges = onDocumentWritten(
  "/generalCourts/{court}/bills/{billId}",
  async event => {
    if (!billChangeAlertsEnabled()) return
    const { before, after } = event.data ?? {}
    if (!before?.exists || !after?.exists) return
    const { court, billId } = event.params
    await alertTestifiers(
      court,
      billId,
      before.data() ?? {},
      after.data() ?? {},
      new Date()
    )
  }
)

/** A bill's id as MAPLE writes it; anything else is not asked for. */
const BILL_ID = /^[A-Za-z0-9]+$/

/** How many notices are written at a time. */
const AT_ONCE = 20

const asBill = (id: string, data: DocumentData): ThreadBill => ({
  id,
  title: String(data.content?.Title ?? "").trim(),
  actions: ((data.history ?? []) as BillHistory).map(line =>
    plainAction(line.Action ?? "")
  )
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

/** Everyone with published testimony on the bill itself: not on a ballot
 * question or a committee of conference that names it. */
const testifiersOf = async (court: string, billId: string) => {
  const testimony = await db
    .collectionGroup("publishedTestimony")
    .where("billId", "==", billId)
    .where("court", "==", Number(court))
    .orderBy("publishedAt", "desc")
    .select("authorUid", "ballotQuestionId", "conferenceId")
    .get()
  return [
    ...new Set(
      testimony.docs.flatMap(doc => {
        const { authorUid, ballotQuestionId, conferenceId } = doc.data()
        return authorUid && !ballotQuestionId && !conferenceId
          ? [authorUid as string]
          : []
      })
    )
  ]
}

/** Those of them who follow the bill, on its own or through a proposal, a
 * hearing or a sub-issue. */
const followersAmong = async (
  uids: string[],
  court: string,
  billId: string
) => {
  const following = new Set<string>()
  for (const group of chunk(uids, 100)) {
    const docs = await db.getAll(
      ...group.map(uid =>
        db.doc(`users/${uid}/activeTopicSubscriptions/bill-${court}-${billId}`)
      )
    )
    docs.forEach((doc, i) => {
      if (doc.exists) following.add(group[i])
    })
  }
  return following
}

export async function alertTestifiers(
  court: string,
  billId: string,
  before: DocumentData,
  after: DocumentData,
  now: Date
) {
  if (!billChangeAlertsEnabled()) return
  const had = (before.history ?? []) as BillHistory
  const has = (after.history ?? []) as BillHistory
  // A history read for the first time, or again after a day it could not be
  // read (it is written empty then), is not news. Nor is one whose lines
  // were only reworded.
  if (had.length === 0 || has.length <= had.length) return
  const added = addedLines(had, has)
  if (added.length === 0) return

  const bill = asBill(billId, after)
  if (!readChange(bill, added, now)) return
  // The bills it was sent on to tell a study order from a new number.
  const named = await readBills(court, numbersNamed(bill, added))
  const change = readChange(bill, added, now, named)
  if (!change) return

  const testifiers = await testifiersOf(court, billId)
  if (testifiers.length === 0) return
  const following = await followersAmong(testifiers, court, billId)
  const told = testifiers.filter(uid => !following.has(uid))

  const { kind, action, branch, newBillId } = change
  const newBill = named.find(other => other.id === newBillId)
  const id = `billChange-${court}-${billId}-${changeKey(change)}`
  let written = 0
  for (const group of chunk(told, AT_ONCE)) {
    const created = await Promise.all(
      group.map(uid => {
        const notice: BillChangeNotificationFields = {
          uid,
          notification: {
            type: "billChange",
            billChange: kind,
            header: bill.title,
            billId,
            court,
            subheader: branch,
            bodyText: action,
            newBillId,
            newBillTitle: newBill?.title || null,
            timestamp: Timestamp.now(),
            delivered: false
          },
          createdAt: Timestamp.now()
        }
        return createdUnlessExists(
          db.doc(`users/${uid}/userNotificationFeed/${id}`).create(notice)
        )
      })
    )
    written += created.filter(Boolean).length
  }
  console.log(
    `${billId} (${court}): ${kind}; told ${written} of ${testifiers.length} who testified`
  )
}
