import {
  billTopicName,
  courtOfGroup,
  GroupRecord,
  groupName,
  groupPath,
  SubIssue,
  SubIssueLookup,
  subIssueTopicName
} from "../shared"
import {
  NewNumbersNotificationFields,
  SubIssueNotificationFields
} from "../notifications/types"

/**
 * What the daily job owes the followers of sub-issues, and of proposals and
 * hearings, worked out from what they follow and which bills are where, with
 * no database in it (updateSubIssueFollowers.ts and
 * updateProposalFollowers.ts read and write).
 */

export type PlacedBill = { id: string; title: string }

export type SubIssueNews = Omit<
  SubIssueNotificationFields["notification"],
  "timestamp" | "delivered"
>

/** How many bills a notice names; it counts the rest. */
export const BILLS_NAMED = 5

const news = (
  change: SubIssueNews["change"],
  { court, issueId, subIssueId, name }: SubIssueLookup,
  bills: PlacedBill[] = []
): SubIssueNews => ({
  type: "subIssue",
  change,
  header: name,
  bodyText: "",
  court: String(court),
  issueId,
  subIssueId,
  bills: bills.slice(0, BILLS_NAMED),
  billCount: bills.length
})

/** The first record of a sub-issue, before its bills are added. */
export const recordFor = (
  uid: string,
  court: number,
  subIssue: SubIssue
): GroupRecord => ({
  type: "subIssue",
  topicName: subIssueTopicName(court, subIssue.id),
  uid,
  billIds: [],
  added: [],
  subIssueLookup: {
    court,
    issueId: subIssue.issue,
    subIssueId: subIssue.id,
    name: subIssue.name
  }
})

export type FollowerPlan = {
  /** The record as it should be; null where it should go. */
  record: GroupRecord | null
  /** Bills to follow for them, by topic. */
  follow: { topicName: string; billId: string }[]
  news: SubIssueNews | null
}

/**
 * Brings one follower's record of a sub-issue up to date.
 *
 * - One MAPLE has closed is taken off, and they are told. Any bills it added
 *   stay followed: the bills are still there.
 * - Bills placed since are followed and told of together. One they follow
 *   already is left as theirs.
 * - Nothing to do is null.
 *
 * `carried` is a record just made from last session's: they are told that
 * too, with the bills it starts with. `told` is the bills a proposal or a
 * hearing they follow holds: they have heard of those (planNumbers), so one
 * placed here is followed and not told of again.
 */
export function planFollower(
  record: GroupRecord,
  subIssue: SubIssue | undefined,
  placed: PlacedBill[],
  follows: ReadonlySet<string>,
  carried = false,
  told: ReadonlySet<string> = new Set()
): FollowerPlan | null {
  const lookup = record.subIssueLookup
  if (!lookup) return null
  if (!subIssue)
    return {
      record: null,
      follow: [],
      // How many bills it had, so that none can be said.
      news: { ...news("closed", lookup), billCount: record.billIds.length }
    }

  // Its name and its issue may have changed since they followed it.
  const now = { ...lookup, name: subIssue.name, issueId: subIssue.issue }
  const known = new Set(record.billIds)
  const gained = placed.filter(bill => !known.has(bill.id))
  if (gained.length === 0 && !carried) return null
  const follow = gained.flatMap(({ id }) => {
    const topicName = billTopicName(lookup.court, id)
    return follows.has(topicName) ? [] : [{ topicName, billId: id }]
  })
  const fresh = gained.filter(bill => !told.has(bill.id))
  return {
    record: {
      ...record,
      subIssueLookup: now,
      billIds: [...record.billIds, ...gained.map(bill => bill.id)],
      added: [...record.added, ...follow.map(f => f.billId)]
    },
    follow,
    news: carried
      ? news("carried", now, gained)
      : fresh.length > 0
      ? news("added", now, fresh)
      : null
  }
}

export type NewNumbersNews = Omit<
  NewNumbersNotificationFields["notification"],
  "timestamp" | "delivered"
>

export type NumbersPlan = {
  /** The record as it should be. */
  record: GroupRecord
  /** Bills to follow for them, by topic. */
  follow: { topicName: string; billId: string }[]
  news: NewNumbersNews | null
}

/**
 * Brings one follower's record of a proposal or a hearing up to date with
 * the bill numbers it has moved to, as the site does for a follower who
 * opens its page (components/shared/FollowingQueries.tsx).
 *
 * - `numbers` are the bills its own were sent on to (shared/lineage.ts).
 *   Those the record did not have are followed. One they follow already is
 *   left as theirs.
 * - They are told of them together, but not of a number in `held`: the
 *   bills of whatever else they follow. A proposal and its hearing gain the
 *   same number, and a sub-issue can be given it too; they hear of it once.
 * - Nothing gained is null.
 */
export function planNumbers(
  record: GroupRecord,
  numbers: PlacedBill[],
  follows: ReadonlySet<string>,
  held: ReadonlySet<string> = new Set()
): NumbersPlan | null {
  if (record.type !== "thread" && record.type !== "hearing") return null
  const court = courtOfGroup(record)
  const known = new Set(record.billIds)
  const gained = numbers.filter(bill => !known.has(bill.id))
  if (gained.length === 0) return null
  const follow = gained.flatMap(({ id }) => {
    const topicName = billTopicName(court, id)
    return follows.has(topicName) ? [] : [{ topicName, billId: id }]
  })
  const fresh = gained.filter(bill => !held.has(bill.id))
  return {
    record: {
      ...record,
      billIds: [...record.billIds, ...gained.map(bill => bill.id)],
      added: [...record.added, ...follow.map(f => f.billId)]
    },
    follow,
    news:
      fresh.length > 0
        ? {
            type: "newNumbers",
            group: record.type,
            header: groupName(record),
            bodyText: "",
            court: String(court),
            path: groupPath(record),
            bills: fresh.slice(0, BILLS_NAMED),
            billCount: fresh.length
          }
        : null
  }
}
