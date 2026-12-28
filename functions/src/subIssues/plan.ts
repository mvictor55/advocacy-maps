import {
  billTopicName,
  GroupRecord,
  SubIssue,
  SubIssueLookup,
  subIssueTopicName
} from "../shared"
import { SubIssueNotificationFields } from "../notifications/types"

/**
 * What the daily job owes the followers of sub-issues, worked out from what
 * they follow and which bills are where, with no database in it
 * (updateSubIssueFollowers.ts reads and writes).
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
 * too, with the bills it starts with.
 */
export function planFollower(
  record: GroupRecord,
  subIssue: SubIssue | undefined,
  placed: PlacedBill[],
  follows: ReadonlySet<string>,
  carried = false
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

  const known = new Set(record.billIds)
  const gained = placed.filter(bill => !known.has(bill.id))
  if (gained.length === 0 && !carried) return null
  const follow = gained.flatMap(({ id }) => {
    const topicName = billTopicName(lookup.court, id)
    return follows.has(topicName) ? [] : [{ topicName, billId: id }]
  })
  return {
    record: {
      ...record,
      subIssueLookup: { ...lookup, name: subIssue.name },
      billIds: [...record.billIds, ...gained.map(bill => bill.id)],
      added: [...record.added, ...follow.map(f => f.billId)]
    },
    follow,
    news: news(
      carried ? "carried" : "added",
      { ...lookup, name: subIssue.name },
      gained
    )
  }
}
