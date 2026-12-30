import { onSchedule } from "firebase-functions/v2/scheduler"
import * as logger from "firebase-functions/logger"
import { DateTime } from "luxon"
import { uniqBy } from "lodash"
import { testimonyEmailsEnabled } from "../environment"
import type { Hearing } from "../events/types"
import { db, Timestamp } from "../firebase"
import { queueLegislatorEmail } from "../legislatorMail/queue"
import { timeZone } from "../malegislature"
import { nameOf } from "../shared/names"
import { BillPosition, Testimony } from "../testimony/types"
import { isCanceled, noticeOf, noticeUrl } from "./plan"
import {
  buildHearingSummary,
  hearingSummarySubject,
  renderHearingSummary,
  renderHearingSummaryText,
  SummaryBill
} from "./summary"
import { planSummary } from "./summaryPlan"

const DEFAULT_FROM = "notifications@mapletestimony.org"
const REPLY_TO = "info@mapletestimony.org"
/** How far ahead hearings are looked at. No notice's deadline is this long
 * before its hearing. */
const DAYS_AHEAD = 30

export const summaryId = (hearingId: string) => `${hearingId}_summary`

/** The public testimony on a bill, oldest first. A co-sign is counted on the
 * testimony it signs and isn't listed as its own. */
async function testimonyOn(court: number, billId: string) {
  const found = await db
    .collectionGroup("publishedTestimony")
    .where("billId", "==", billId)
    .where("ballotQuestionId", "==", null)
    .where("conferenceId", "==", null)
    .where("court", "==", court)
    .orderBy("publishedAt", "desc")
    .get()
  return found.docs
    .map(d => d.data() as Testimony)
    .reverse()
    .flatMap(t =>
      t.cosignOfId || !BillPosition.guard(t.position)
        ? []
        : [
            {
              uid: t.authorUid,
              author: nameOf(t),
              position: t.position,
              cosigns: t.cosignCount ?? 0
            }
          ]
    )
}

const today = (at: number) =>
  DateTime.fromMillis(at, { zone: timeZone }).toISODate()

/** Sends the summary of one hearing if it is due at `now`. */
async function summarize(
  id: string,
  { content, startsAt, notice }: Hearing,
  now: number
): Promise<"sent" | "notDue" | "notSent"> {
  if (isCanceled({ status: content.Status })) return "notDue"
  const hearingAt = startsAt.toMillis()
  const text = noticeOf({ notice, content })
  const agenda = uniqBy(
    content.HearingAgendas.flatMap(a => a.DocumentsInAgenda),
    d => `${d.GeneralCourtNumber}/${d.BillNumber}`
  )
  // A notice can set a deadline for each chamber's bills, so until it is known
  // which bills have testimony, any of the days they give may be the one.
  const isDue = (billIds: string[]) => {
    const plan = planSummary(text, hearingAt, billIds)
    return plan.ready && today(plan.at) === today(now) && plan.neededBy > now
      ? plan
      : undefined
  }
  if (!agenda.some(d => isDue([d.BillNumber]))) return "notDue"

  const bills: SummaryBill[] = (
    await Promise.all(
      agenda.map(async d => ({
        court: d.GeneralCourtNumber,
        id: d.BillNumber,
        title: d.Title,
        testimony: await testimonyOn(d.GeneralCourtNumber, d.BillNumber)
      }))
    )
  ).filter(b => b.testimony.length)
  if (!bills.length) return "notSent"
  const plan = isDue(bills.map(b => b.id))
  if (!plan) return "notDue"

  const data = buildHearingSummary({
    committee: content.Name || "The committee",
    hearingAt,
    noticeUrl: noticeUrl(id),
    bills,
    now
  })
  const outcome = await queueLegislatorEmail(
    summaryId(id),
    plan.to,
    {
      from: `"MAPLE" <${process.env.LETTER_FROM ?? DEFAULT_FROM}>`,
      replyTo: REPLY_TO,
      headers: {
        "X-SMTPAPI": JSON.stringify({ category: ["hearing-summary"] })
      },
      message: {
        subject: hearingSummarySubject(bills, plan.subject),
        text: renderHearingSummaryText(data),
        html: renderHearingSummary(data)
      }
    },
    {
      kind: "hearingSummary",
      court: bills[0].court,
      memberCodes: [],
      hearingId: id,
      bills: bills.map(b => ({
        billId: b.id,
        testimony: b.testimony.length,
        cosigns: b.testimony.reduce((sum, t) => sum + t.cosigns, 0)
      }))
    }
  )
  return outcome === "queued" ? "sent" : "notSent"
}

/** Sends every summary that is due on the day of `now`: one for a hearing,
 * whatever runs again. One that fails fails the run, after the others, so the
 * scheduler tries it again. */
export async function sendDueSummaries(now = Date.now()) {
  const hearings = await db
    .collection("events")
    .where("type", "==", "hearing")
    .where("startsAt", ">", Timestamp.fromMillis(now))
    .where(
      "startsAt",
      "<",
      Timestamp.fromMillis(now + DAYS_AHEAD * 24 * 60 * 60 * 1000)
    )
    .get()
  const sent: string[] = []
  const failed: string[] = []
  for (const doc of hearings.docs) {
    try {
      const outcome = await summarize(doc.id, doc.data() as Hearing, now)
      if (outcome === "sent") sent.push(doc.id)
    } catch (err) {
      logger.error(`The summary for ${doc.id} failed`, err)
      failed.push(doc.id)
    }
  }
  logger.info(`Sent ${sent.length} hearing summaries`)
  if (failed.length) throw Error(`Summaries for ${failed.join(", ")} failed`)
  return sent
}

export const sendHearingSummaries = onSchedule(
  {
    schedule: "0 9 * * 1-5", // 9:00 AM, Monday to Friday
    timeZone,
    timeoutSeconds: 540,
    retryCount: 3,
    maxInstances: 1
  },
  async () => {
    if (!testimonyEmailsEnabled()) return
    await sendDueSummaries()
  }
)
