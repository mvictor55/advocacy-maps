import { plainName } from "./hearingNames"
import { goesBySubIssues, subIssueOf } from "./subIssues"

/**
 * What a reader follows that stands for many bills: a proposal (a thread), a
 * hearing, or a sub-issue. MAPLE sends updates by bill number, so following
 * one follows each of its bills, and keeps a record of its own that names it
 * and the bills it added (components/shared/FollowingQueries.tsx).
 */
export type ThreadLookup = {
  court: number
  issueId: string
  hearingId: number
  /** The thread's first bill heard: with the hearing, its address. */
  billId: string
  /** The title of the bill that carries it. */
  title: string
}

export type HearingLookup = {
  court: number
  issueId: string
  hearingId: number
  /** The committee's name for what it covered, and the day. */
  name: string
  startsAt: number
}

export type SubIssueLookup = {
  court: number
  issueId: string
  subIssueId: number
  name: string
}

export type GroupRecord = {
  type: "thread" | "hearing" | "subIssue"
  topicName: string
  uid: string
  /** Every bill number it had when it was last brought up to date. */
  billIds: string[]
  /** Those the reader did not follow already, which go when it does. */
  added: string[]
  threadLookup?: ThreadLookup
  hearingLookup?: HearingLookup
  subIssueLookup?: SubIssueLookup
}

export const GROUP_TYPES = [
  "thread",
  "hearing",
  "subIssue"
] as const satisfies readonly GroupRecord["type"][]

export const billTopicName = (court: number, billId: string) =>
  `bill-${court}-${billId}`

export const courtOfGroup = (group: GroupRecord) =>
  (group.subIssueLookup ?? group.hearingLookup ?? group.threadLookup)?.court ??
  0

/** The bills followed only because something holding them is, by topic. */
export const billsThrough = (groups: GroupRecord[]) =>
  new Set(
    groups.flatMap(group =>
      group.added.map(id => billTopicName(courtOfGroup(group), id))
    )
  )

/** What a bill is followed through: the proposal where there is one, since it
 * says most, then the sub-issue. Null for a bill followed on its own. */
export function groupThrough(
  groups: GroupRecord[],
  court: number,
  billId: string
): GroupRecord | null {
  if (!billsThrough(groups).has(billTopicName(court, billId))) return null
  const holding = groups.filter(
    group => courtOfGroup(group) === court && group.billIds.includes(billId)
  )
  for (const type of ["thread", "subIssue", "hearing"] as const) {
    const found = holding.find(group => group.type === type)
    if (found) return found
  }
  return null
}

/** The name a reader knows a group by. A hearing goes by MAPLE's plain name
 * for it, as on its own page, and otherwise by the
 * committee's title. */
export const groupName = (group: GroupRecord) =>
  group.threadLookup?.title ??
  group.subIssueLookup?.name ??
  (group.hearingLookup && plainName(group.hearingLookup.hearingId)) ??
  group.hearingLookup?.name ??
  ""

/** A thread's page on the site: under its hearing, by a bill heard there. In
 * an issue that goes by sub-issues the address leads on to the page under the
 * thread's own part (components/issues/loadThread.ts), so a record kept from before
 * still opens it. */
export const threadPath = (
  court: number,
  issueId: string,
  hearingId: number,
  billId: string
) => `/issues/${court}/${issueId}/${hearingId}/${billId}`

/** The page of a hearing somebody follows: its own under its issue or, once
 * the issue goes by sub-issues, MAPLE's page of the hearing. A sub-issue can
 * have the hearing's number and hold other bills. */
export const followedHearingPath = ({
  court,
  issueId,
  hearingId
}: {
  court: number
  issueId: string
  hearingId: number
}) =>
  goesBySubIssues(court)
    ? `/hearing/${hearingId}`
    : `/issues/${court}/${issueId}/${hearingId}`

/** A group's page on the site. */
export function groupPath(group: GroupRecord) {
  const { threadLookup: thread, subIssueLookup, hearingLookup } = group
  if (thread)
    return threadPath(
      thread.court,
      thread.issueId,
      thread.hearingId,
      thread.billId
    )
  if (subIssueLookup) {
    const { court, issueId, subIssueId } = subIssueLookup
    return `/issues/${court}/${
      subIssueOf(subIssueId)?.issue ?? issueId
    }/${subIssueId}`
  }
  return hearingLookup ? followedHearingPath(hearingLookup) : "/issues"
}
