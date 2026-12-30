import { onSchedule } from "firebase-functions/v2/scheduler"
import * as logger from "firebase-functions/logger"
import { uniq } from "lodash"
import { buildLetterEmail } from "../conferenceLetters/letters"
import { isProduction, testimonyEmailsEnabled } from "../environment"
import { db, Timestamp } from "../firebase"
import { queueLegislatorEmail } from "../legislatorMail/queue"
import { timeZone } from "../malegislature"
import { Testimony } from "../testimony/types"
import { emailsToSend, officeKey, WaitingEmail } from "./pacing"
import { markNotSent, whyNotNow } from "./store"
import { TestimonyEmail } from "./types"

const DEFAULT_FROM = "notifications@mapletestimony.org"
const HOUR = 60 * 60 * 1000

type Saved = TestimonyEmail & { id: string }

const refOf = ({ id }: { id: string }) => db.doc(`/testimonyEmails/${id}`)

async function withStatus(status: TestimonyEmail["status"]) {
  const snap = await db
    .collection("/testimonyEmails")
    .where("status", "==", status)
    .get()
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as TestimonyEmail) }))
}

/** Marks the emails handed to the mail service as it has reported on them. It
 * says it sent one, never that one arrived. */
async function settle() {
  const queued = await withStatus("queued")
  if (!queued.length) return
  const mails = await db.getAll(...queued.map(e => db.doc(`/emails/${e.id}`)))
  await Promise.all(
    queued.map(async (e, i) => {
      const state = mails[i].data()?.delivery?.state
      if (state === "SUCCESS") await refOf(e).update({ status: "sent" })
      if (state === "ERROR") await refOf(e).update({ status: "failed" })
    })
  )
}

/** How many emails each office was sent in the hour before `now`. */
async function lastHour(now: number) {
  const snap = await db
    .collection("/testimonyEmails")
    .where("queuedAt", ">", Timestamp.fromMillis(now - HOUR))
    .get()
  const counts = new Map<string, number>()
  snap.docs
    .flatMap(d => uniq((d.data() as TestimonyEmail).addresses.map(officeKey)))
    .forEach(office => counts.set(office, (counts.get(office) ?? 0) + 1))
  return counts
}

/** Those of these emails whose testimony stands as it was approved. The rest
 * are marked as not sent. */
async function stillApproved(emails: Saved[]) {
  if (!emails.length) return []
  const published = await db.getAll(
    ...emails.map(e =>
      db.doc(`/users/${e.uid}/publishedTestimony/${e.testimonyId}`)
    )
  )
  const reasons = emails.map((e, i) =>
    whyNotNow(e, published[i].data() as Testimony | undefined)
  )
  await Promise.all(
    emails.map((e, i) => reasons[i] && markNotSent(e.id, reasons[i]!))
  )
  return emails.filter((_, i) => !reasons[i])
}

/** The next hearing on each email's bill, for one set since it was approved. */
async function nextHearings(emails: Saved[], now: number) {
  const paths = uniq(
    emails.map(e => `/generalCourts/${e.court}/bills/${e.billId}`)
  )
  if (!paths.length) return new Map<string, number>()
  const bills = await db.getAll(...paths.map(p => db.doc(p)))
  return new Map(
    bills.flatMap((b, i) => {
      const at = (b.data()?.nextHearingAt as Timestamp | undefined)?.toMillis()
      return at && at > now ? [[paths[i], at] as const] : []
    })
  )
}

/** Hands one email to the mail service and records it, once. A job that ran
 * and stopped halfway leaves it queued under the same id, which a second try
 * finds and marks. */
async function send(e: Saved, now: number) {
  const email = buildLetterEmail({
    letter: e.letter,
    author: e.author,
    fromAddress: process.env.LETTER_FROM ?? DEFAULT_FROM
  })
  const outcome = await queueLegislatorEmail(
    e.id,
    e.addresses,
    // Outside production nobody but the test address gets one, the author's
    // copy included.
    isProduction() ? email : { ...email, cc: [] },
    {
      kind: "testimony",
      to: e.kind === "legislators" ? "legislators" : "committee",
      court: e.court,
      billId: e.billId,
      memberCodes: e.memberCodes,
      uid: e.uid,
      testimonyId: e.testimonyId,
      version: e.version,
      updated: e.updated,
      ...(e.campaignId && { campaignId: e.campaignId })
    }
  )
  if (outcome === "noRecipients") return markNotSent(e.id, "noTestAddress")
  return refOf(e).update({
    status: "queued",
    queuedAt: Timestamp.fromMillis(now)
  })
}

/** One run of the job: marks what was sent, then sends what the pacing rule
 * (pacing.ts) lets go now. */
export async function sendWaitingEmails(now = Date.now()) {
  await settle()
  const waiting = await stillApproved(await withStatus("waiting"))
  if (!waiting.length) return []

  const next = await nextHearings(waiting, now)
  const byId = new Map(waiting.map(e => [e.id, e]))
  const order = emailsToSend(
    waiting.map((e): WaitingEmail => {
      const dates = [
        e.neededBy?.toMillis(),
        next.get(`/generalCourts/${e.court}/bills/${e.billId}`)
      ].filter((d): d is number => d !== undefined && d > now)
      return {
        id: e.id,
        offices: e.addresses,
        approvedAt: e.approvedAt.toMillis(),
        ...(dates.length && { neededBy: Math.min(...dates) })
      }
    }),
    await lastHour(now),
    now
  )

  const sent: string[] = []
  const failed: string[] = []
  for (const id of order) {
    const e = byId.get(id)!
    try {
      // Read again, for an edit made since the run began.
      if (!(await stillApproved([e])).length) continue
      await send(e, now)
      sent.push(id)
    } catch (err) {
      logger.error(`Testimony email ${id} failed`, err)
      failed.push(id)
    }
  }
  logger.info(
    `Sent ${sent.length} testimony emails; ${waiting.length - sent.length} not`
  )
  if (failed.length) throw new Error(`Emails ${failed.join(", ")} failed`)
  return sent
}

export const sendTestimonyEmails = onSchedule(
  {
    schedule: "every 5 minutes",
    timeZone,
    timeoutSeconds: 240,
    maxInstances: 1
  },
  async () => {
    if (!testimonyEmailsEnabled()) return
    await sendWaitingEmails()
  }
)
