/** Which emails MAPLE can send for one piece of testimony on a bill, and the
 * exact letters, or why it can't. The page draws this for the author to
 * approve; the server works it out again and sends only what is the same.
 * Pure. */

import type { BillPosition } from "../testimony/types"
import {
  billNumber,
  Letter,
  LetterMember,
  renderCommitteeLetter,
  renderLegislatorsLetter
} from "./letter"
import {
  NoticeDate,
  NoticeProblem,
  noticeText,
  readHearingNotice
} from "./notice"
import { planSummary } from "./summaryPlan"

export type EmailKind = "legislators" | "committee"

/** A legislator as the member document has them, with where their mail goes. */
export type PlanMember = LetterMember & { memberCode: string; email?: string }

export type PlanHearing = {
  /** The event's document id, "hearing-5205". */
  id: string
  /** Milliseconds. */
  startsAt: number
  status?: string
  /** The committee holding it. */
  committee?: string
  committeeCode?: string
  /** The notice as MAPLE has it (`noticeOf`). */
  notice: string
}

export type PlanInput = {
  now: number
  authorUid: string
  author: string
  email: string
  bill: {
    court: number
    id: string
    title: string
    /** The code of the committee the bill is with. */
    committeeCode?: string
  }
  position: BillPosition
  content: string
  hasAttachment?: boolean
  cosign?: { author: string; content: string }
  representative?: PlanMember
  senator?: PlanMember
  /** The hearings with the bill on their agenda. */
  hearings: PlanHearing[]
  /** Who already has an email on this testimony. */
  earlier?: { legislators?: boolean; committee?: boolean }
}

export type WhyNotLegislators =
  | "noName"
  /** A co-sign without a note is only counted. */
  | "noNote"
  | "noLegislators"
  | "noLegislatorEmail"

export type WhyNotCommittee =
  | "noName"
  | "cosign"
  | "noHearing"
  | NoticeProblem
  | "notYetOpen"
  | "deadlinePassed"
  | "hearingOver"

/** The hearing the committee's email is about, and what its notice says. */
export type PlanNotice = {
  hearingId: string
  startsAt: number
  committee: string
  text: string
  opens?: NoticeDate
  deadline?: NoticeDate
}

export type LegislatorsPlan =
  | {
      ready: true
      letter: Letter
      addresses: string[]
      memberCodes: string[]
      neededBy?: number
    }
  | { ready: false; why: WhyNotLegislators }

export type CommitteePlan =
  | {
      ready: true
      letter: Letter
      addresses: string[]
      notice: PlanNotice
      neededBy?: number
    }
  | { ready: false; why: WhyNotCommittee; notice?: PlanNotice }

export type EmailPlan = {
  legislators: LegislatorsPlan
  committee: CommitteePlan
  /** Whether this testimony is still to be counted in the summary MAPLE sends
   * the committee before the hearing: as things stand, or only if the bill
   * gets a hearing. Unset where no summary is to come. */
  summary?: "planned" | "ifHearing"
}

/** The name testimony is signed with, empty where its author has given none:
 * an email to an office is never from nobody. */
export const authorName = (fullName?: string | null) =>
  !fullName || fullName === "Anonymous" ? "" : fullName.trim()

/** All that MAPLE has of a hearing's notice. Hearings copied before the whole
 * notice was kept have only what the Legislature's API gives of it. */
export const noticeOf = (h: {
  notice?: string
  content: { Description?: string | null }
}) => h.notice || h.content.Description || ""

export const isCanceled = (h: Pick<PlanHearing, "status">) =>
  /^cancel/i.test(h.status ?? "")

/** The hearing that matters now: the next one, or else the last. */
export function hearingFor(hearings: PlanHearing[], now: number) {
  const held = hearings
    .filter(h => !isCanceled(h))
    .sort((a, b) => a.startsAt - b.startsAt)
  return held.find(h => h.startsAt > now) ?? held[held.length - 1]
}

function planCommittee(i: PlanInput, hearing?: PlanHearing): CommitteePlan {
  const no = (why: WhyNotCommittee, notice?: PlanNotice) =>
    ({ ready: false, why, ...(notice && { notice }) } as const)
  if (i.cosign) return no("cosign")
  if (!hearing) return no("noHearing")

  const reading = readHearingNotice(hearing.notice, {
    billId: i.bill.id,
    bill: billNumber(i.bill.id),
    hearingAt: hearing.startsAt
  })
  const notice: PlanNotice = {
    hearingId: hearing.id,
    startsAt: hearing.startsAt,
    committee: hearing.committee || "committee",
    text: noticeText(hearing.notice),
    ...(reading.clear && reading.opens && { opens: reading.opens }),
    ...(reading.clear && reading.deadline && { deadline: reading.deadline })
  }
  if (!i.author) return no("noName", notice)

  const { now } = i
  const over = hearing.startsAt <= now
  const stillThere =
    !i.bill.committeeCode || i.bill.committeeCode === hearing.committeeCode
  // Once it is over, only a notice that says it takes testimony later does.
  if (over && !(reading.clear && (reading.deadline || reading.untilActedOn)))
    return no("hearingOver", notice)
  if (!reading.clear) return no(reading.why, notice)
  const { opens, deadline, untilActedOn } = reading
  if (opens && opens.at > now) return no("notYetOpen", notice)
  if (deadline && deadline.at <= now) return no("deadlinePassed", notice)
  if (over && !deadline && untilActedOn && !stillThere)
    return no("hearingOver", notice)

  const dates = [over ? undefined : hearing.startsAt, deadline?.at].filter(
    (d): d is number => d !== undefined
  )
  return {
    ready: true,
    letter: renderCommitteeLetter({
      ...i,
      updated: i.earlier?.committee,
      committee: notice.committee,
      to: reading.to,
      subject: reading.subject
    }),
    addresses: reading.to,
    notice,
    ...(dates.length && { neededBy: Math.min(...dates) })
  }
}

function planLegislators(i: PlanInput, hearing?: PlanHearing): LegislatorsPlan {
  if (!i.author) return { ready: false, why: "noName" }
  if (i.cosign && !i.content.trim()) return { ready: false, why: "noNote" }
  const saved = [i.representative, i.senator].filter(m => !!m)
  if (!saved.length) return { ready: false, why: "noLegislators" }
  // Only those who can be sent it are written to, so the greeting names
  // exactly who gets it.
  const [representative, senator] = [i.representative, i.senator].map(m =>
    m?.email ? m : undefined
  )
  const reached = [representative, senator].filter((m): m is PlanMember => !!m)
  if (!reached.length) return { ready: false, why: "noLegislatorEmail" }
  return {
    ready: true,
    letter: renderLegislatorsLetter({
      ...i,
      updated: i.earlier?.legislators,
      representative,
      senator
    }),
    addresses: reached.map(m => m.email!),
    memberCodes: reached.map(m => m.memberCode),
    ...(hearing && hearing.startsAt > i.now && { neededBy: hearing.startsAt })
  }
}

function summaryAhead(
  i: PlanInput,
  hearing?: PlanHearing
): EmailPlan["summary"] {
  if (!hearing) return "ifHearing"
  const plan = planSummary(hearing.notice, hearing.startsAt, [i.bill.id])
  return plan.ready && plan.at > i.now ? "planned" : undefined
}

export function planTestimonyEmails(i: PlanInput): EmailPlan {
  const hearing = hearingFor(i.hearings, i.now)
  const summary = summaryAhead(i, hearing)
  return {
    legislators: planLegislators(i, hearing),
    committee: planCommittee(i, hearing),
    ...(summary && { summary })
  }
}

/** The page of the Legislature's site with the full notice. */
export const noticeUrl = (hearingId: string) =>
  `https://malegislature.gov/Events/Hearings/Detail/${hearingId.replace(
    /^hearing-/,
    ""
  )}`
