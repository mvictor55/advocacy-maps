import { onSchedule } from "firebase-functions/v2/scheduler"
import * as logger from "firebase-functions/logger"
import { DateTime } from "luxon"
import { uniq } from "lodash"
import { buildLetterEmail } from "../conferenceLetters/letters"
import { isProduction, testimonyEmailsEnabled } from "../environment"
import { db, Timestamp } from "../firebase"
import { queueLegislatorEmail } from "../legislatorMail/queue"
import { timeZone } from "../malegislature"
import { Testimony } from "../testimony/types"
import { renderCosignTotalLetter } from "./letter"
import { emailsToSend, officeKey, WaitingEmail } from "./pacing"
import { cosignTotalAt, isCanceled, PlanHearing } from "./plan"
import { readHearings } from "./store"
import { NotSentReason, TestimonyEmail } from "./types"

const DEFAULT_FROM = "notifications@mapletestimony.org"
const HOUR = 60 * 60 * 1000

type Saved = TestimonyEmail & { id: string }

const refOf = ({ id }: { id: string }) => db.doc(`/testimonyEmails/${id}`)

const notSent = (e: Saved, reason: NotSentReason) =>
  refOf(e).update({ status: "notSent", reason })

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

const publishedFor = async (e: Saved) =>
  (
    await db.doc(`/users/${e.uid}/publishedTestimony/${e.testimonyId}`).get()
  ).data() as Testimony | undefined

/** What a waiting co-sign total comes to: not yet, or an email ready to go,
 * or one that never will be. Nothing is sent where nobody co-signed. */
async function dueTotal(
  e: Saved,
  hearing: PlanHearing | undefined,
  now: number
): Promise<Saved | undefined> {
  if (!hearing || isCanceled(hearing)) {
    await notSent(e, "hearingCanceled")
    return undefined
  }
  // The hearing as it stands today: one that is moved moves this with it.
  const deadline = e.deadline?.toMillis()
  if (now < cosignTotalAt(hearing.startsAt, deadline)) return undefined
  const neededBy = Math.min(hearing.startsAt, deadline ?? hearing.startsAt)
  if (neededBy <= now) {
    await notSent(e, "hearingOver")
    return undefined
  }
  const pub = await publishedFor(e)
  const cosigns = pub?.cosignCount ?? 0
  const reason: NotSentReason | undefined = !pub
    ? "withdrawn"
    : pub.version !== e.version
    ? "edited"
    : !cosigns
    ? "noCosigns"
    : undefined
  if (reason) {
    await notSent(e, reason)
    return undefined
  }
  return {
    ...e,
    neededBy: Timestamp.fromMillis(neededBy),
    letter: renderCosignTotalLetter(e.letter, {
      cosigns,
      sentOn: DateTime.fromMillis(e.approvedAt.toMillis(), {
        zone: timeZone
      }).toFormat("LLLL d, yyyy")
    })
  }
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
  if (outcome === "noRecipients") return notSent(e, "noTestAddress")
  return refOf(e).update({
    status: "queued",
    queuedAt: Timestamp.fromMillis(now),
    letter: e.letter
  })
}

/** One run of the job: marks what was sent, then sends what the pacing rule
 * (pacing.ts) lets go now. */
export async function sendWaitingEmails(now = Date.now()) {
  await settle()
  const waiting = await withStatus("waiting")
  if (!waiting.length) return []

  const totals = waiting.filter(e => e.kind === "cosignTotal")
  const hearings = new Map(
    (await readHearings(uniq(totals.flatMap(e => e.hearingId ?? [])))).map(
      h => [h.id, h]
    )
  )
  const ready: Saved[] = waiting.filter(e => e.kind !== "cosignTotal")
  for (const e of totals) {
    const due = await dueTotal(e, hearings.get(e.hearingId ?? ""), now)
    if (due) ready.push(due)
  }

  const next = await nextHearings(ready, now)
  const byId = new Map(ready.map(e => [e.id, e]))
  const order = emailsToSend(
    ready.map((e): WaitingEmail => {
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
      if (!(await publishedFor(e))) await notSent(e, "withdrawn")
      else {
        await send(e, now)
        sent.push(id)
      }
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
