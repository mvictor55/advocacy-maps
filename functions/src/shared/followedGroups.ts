import { subIssueOf } from "./subIssues"

/**
 * What a reader follows that stands for many bills: a proposal (a thread) or a
 * sub-issue. MAPLE sends updates by bill number, so following one follows each
 * of its bills, and keeps a record of its own that names it and the bills it
 * added (components/shared/FollowingQueries.tsx).
 */
export type ThreadLookup = {
  court: number
  /** The first of the proposal's bills by number, which its address names. A
   * record kept from before proposals had one address names another. */
  billId: string
  /** The title of the bill furthest along. */
  title: string
}

export type SubIssueLookup = {
  court: number
  issueId: string
  subIssueId: number
  name: string
}

export type GroupRecord = {
  type: "thread" | "subIssue"
  topicName: string
  uid: string
  /** Every bill number it had when it was last brought up to date. */
  billIds: string[]
  /** Those the reader did not follow already, which go when it does. */
  added: string[]
  threadLookup?: ThreadLookup
  subIssueLookup?: SubIssueLookup
}

export const GROUP_TYPES = [
  "thread",
  "subIssue"
] as const satisfies readonly GroupRecord["type"][]

export const billTopicName = (court: number, billId: string) =>
  `bill-${court}-${billId}`

/** The topic of a proposal's record, by the first of its bills. */
export const threadTopicName = ({
  court,
  billId
}: Pick<ThreadLookup, "court" | "billId">) => `thread-${court}-${billId}`

export const courtOfGroup = (group: GroupRecord) =>
  (group.subIssueLookup ?? group.threadLookup)?.court ?? 0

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
  for (const type of ["thread", "subIssue"] as const) {
    const found = holding.find(group => group.type === type)
    if (found) return found
  }
  return null
}

/** The name a reader knows a group by. */
export const groupName = (group: GroupRecord) =>
  group.threadLookup?.title ?? group.subIssueLookup?.name ?? ""

/** A proposal's one address, by any of its bill numbers: the page leads on to
 * the first of them (pages/issues/[court]/proposals/[bill].tsx). */
export const proposalPath = (court: number, billId: string) =>
  `/issues/${court}/proposals/${billId}`

/** The place on a page with the button that follows it, and unfollows it: where
 * a notice's link to unfollow goes. */
export const FOLLOW_PLACE = "follow"

/** A group's page on the site. */
export function groupPath(group: GroupRecord) {
  const { threadLookup: thread, subIssueLookup } = group
  if (thread) return proposalPath(thread.court, thread.billId)
  if (subIssueLookup) {
    const { court, issueId, subIssueId } = subIssueLookup
    return `/issues/${court}/${
      subIssueOf(subIssueId)?.issue ?? issueId
    }/${subIssueId}`
  }
  return "/issues"
}

/** The sub-issue that brought every one of several proposals to a reader, to say
 * it once; null where there is no one sub-issue, or one proposal. */
export const throughOne = (
  items: readonly { through: string | null }[]
): string | null =>
  items.length > 1 && items.every(({ through }) => through === items[0].through)
    ? items[0].through
    : null
