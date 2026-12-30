/** Whether, when and where a hearing's summary goes. The job sends by it, and
 * the page tells authors by it. Pure, so the website can import it. */

import { summaryTime } from "./businessDays"
import { billNumber } from "./letter"
import {
  NoticeProblem,
  NoticeReading,
  NoticeSubject,
  readHearingNotice
} from "./notice"

/** How the summary goes to the committee, by what its notice says of every
 * bill in it. */
export type SummaryPlan =
  | {
      ready: true
      to: string[]
      subject?: NoticeSubject
      /** 9 a.m. on the last business day before the hearing or deadline. */
      at: number
      /** The hearing or the deadline, whichever is first. */
      neededBy: number
    }
  | { ready: false; why: NoticeProblem | "notYetOpen" }

/** Reads the notice for each bill in the summary. It has to be clear for all
 * of them. Where it has an address for each chamber's bills, the one email
 * goes to each that is needed. */
export function planSummary(
  notice: string,
  hearingAt: number,
  billIds: string[]
): SummaryPlan {
  const readings = billIds.map(billId =>
    readHearingNotice(notice, { billId, bill: billNumber(billId), hearingAt })
  )
  const clear: Extract<NoticeReading, { clear: true }>[] = []
  for (const reading of readings) {
    if (!reading.clear) return { ready: false, why: reading.why }
    clear.push(reading)
  }
  // A subject with a bill's number in it can't be set for several.
  const subjects = new Set(clear.map(r => JSON.stringify(r.subject ?? null)))
  if (subjects.size > 1) return { ready: false, why: "asksForSubject" }

  const deadlines = clear.flatMap(r => r.deadline?.at ?? [])
  const neededBy = Math.min(hearingAt, ...deadlines)
  const at = summaryTime(neededBy)
  if (clear.some(r => r.opens && r.opens.at > at))
    return { ready: false, why: "notYetOpen" }
  return {
    ready: true,
    to: [
      ...new Map(
        clear.flatMap(r => r.to.map(a => [a.toLowerCase(), a] as const))
      ).values()
    ],
    ...(clear[0]?.subject && { subject: clear[0].subject }),
    at,
    neededBy
  }
}
