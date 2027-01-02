import {
  Apart,
  billTopicName,
  byNumber,
  courtOfGroup,
  FOLLOW_PLACE,
  GroupRecord,
  groupName,
  groupPath,
  Move,
  proposalPath,
  readVersions,
  SubIssue,
  SubIssueLookup,
  subIssueTopicName,
  threadTopicName
} from "../shared"
import { omnibusOf } from "../shared/omnibus"
import { plainAction } from "../notifications/billChanges"
import {
  MovedOn,
  MovedOnNotificationFields,
  SubIssueNotificationFields,
  TakenOut,
  TakenOutNotificationFields
} from "../notifications/types"

/**
 * What the daily job owes the followers of sub-issues, proposals and bills,
 * worked out from what they follow and which bills are where, with no database
 * in it (updateSubIssueFollowers.ts, updateProposalFollowers.ts and
 * updateBillFollowers.ts read and write).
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
 * too, with the bills it starts with. `told` is the bills they hear of another
 * way, so that one placed here is followed and not told of again: those a
 * proposal they follow holds, and those that a bill of this one went into.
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

export type MovedOnNews = Omit<
  MovedOnNotificationFields["notification"],
  "timestamp" | "delivered"
>

type Versions = ReturnType<typeof readVersions>

/** The moves that lead on from some bills, to bills MAPLE has: theirs, those of
 * the bills they went into, and so on. */
export function movesOn(
  versions: Versions,
  bills: ReadonlyMap<string, unknown>,
  ids: readonly string[]
): Move[] {
  const moves: Move[] = []
  const reached = [...ids]
  for (let at = 0; at < reached.length; at++)
    for (const move of versions.movesFrom(reached[at])) {
      if (!bills.has(move.to)) continue
      moves.push(move)
      if (!reached.includes(move.to)) reached.push(move.to)
    }
  return moves
}

/** What a follower is told of some moves, in one notice: those that went into
 * one bill the same way are told together. */
export function movedOnNews(
  { group, header, court, path }: Omit<MovedOnNews, NewsOfMoves>,
  moves: Move[],
  titleOf: (id: string) => string
): MovedOnNews | null {
  const told = new Map<string, MovedOn>()
  for (const { from, to, how, drafted, action } of moves) {
    const key = `${to} ${how} ${drafted}`
    const same = told.get(key)
    if (same) same.from = [...new Set([...same.from, from])].sort(byNumber)
    else
      told.set(key, {
        from: [from],
        to,
        title: titleOf(to),
        how,
        drafted,
        action: plainAction(action)
      })
  }
  if (told.size === 0) return null
  return {
    type: "movedOn",
    group,
    header,
    bodyText: "",
    court,
    path,
    moves: [...told.values()].slice(0, BILLS_NAMED),
    moveCount: told.size
  }
}
type NewsOfMoves = "type" | "bodyText" | "moves" | "moveCount"

/** The notice of moves among the bills somebody follows through something. */
export const groupMovedOn = (
  record: GroupRecord,
  moves: Move[],
  titleOf: (id: string) => string
) =>
  movedOnNews(
    {
      group: record.type,
      header: groupName(record),
      court: String(courtOfGroup(record)),
      path: `${groupPath(record)}#${FOLLOW_PLACE}`
    },
    moves,
    titleOf
  )

/** Whether something they follow has both ends of a move, and so has told them
 * of it. */
export const toldBy =
  (groups: readonly GroupRecord[]) =>
  ({ from, to }: Move) =>
    groups.some(({ billIds }) => billIds.includes(from) && billIds.includes(to))

/** The bill that the record of a proposal goes by. One with no bill of its own is
 * followed by what its page goes by (InsideProposal in shared/omnibus), and has
 * none until a bill turns up that is just that proposal. */
export const billOfRecord = ({
  threadLookup
}: Pick<GroupRecord, "threadLookup">): string | null => {
  if (!threadLookup) return null
  const { court, billId } = threadLookup
  const inside = omnibusOf(court).inside.find(({ key }) => key === billId)
  return inside ? inside.own[0] ?? null : billId
}

export type MovesPlan = {
  /** The record as it should be. */
  record: GroupRecord
  /** Bills to follow for them, by topic. */
  follow: { topicName: string; billId: string }[]
  /** What there is to tell of. */
  moves: Move[]
}

/**
 * Brings one follower's record of a proposal up to date, as the site does for a
 * follower who opens its page (components/shared/FollowingQueries.tsx).
 *
 * - A bill that has joined the proposal since is followed, and nothing is told
 *   of it: its first news says that it is part of the proposal. So is one that
 *   has joined a proposal theirs went into.
 * - The bills theirs went into are followed, and the moves that led to them are
 *   there to tell of. A House and a Senate bill can go into different bills,
 *   and both are followed.
 * - One they follow already is left as theirs.
 * - Nothing gained is null.
 */
export function planMoves(
  record: GroupRecord,
  versions: Versions,
  bills: ReadonlyMap<string, unknown>,
  follows: ReadonlySet<string>
): MovesPlan | null {
  const court = courtOfGroup(record)
  const known = new Set(record.billIds)
  const first = billOfRecord(record)
  const now = first ? versions.followedWith(first) : []
  const moves = movesOn(versions, bills, [
    ...new Set([...record.billIds, ...now])
  ])
  const gained = [...new Set([...now, ...moves.map(({ to }) => to)])].filter(
    id => !known.has(id)
  )
  if (gained.length === 0) return null
  const follow = gained.flatMap(id => {
    const topicName = billTopicName(court, id)
    return follows.has(topicName) ? [] : [{ topicName, billId: id }]
  })
  return {
    record: {
      ...record,
      billIds: [...record.billIds, ...gained],
      added: [...record.added, ...follow.map(f => f.billId)]
    },
    follow,
    moves: moves.filter(({ to }) => gained.includes(to))
  }
}

export type TakenOutNews = Omit<
  TakenOutNotificationFields["notification"],
  "timestamp" | "delivered"
>

export type TakenOutPlan = {
  /** The record without the bills that were taken out. */
  record: GroupRecord
  /** The records of the proposals those are in now: one they have, or a new
   * one. */
  others: GroupRecord[]
  news: TakenOutNews
}

/**
 * Parts one follower's record of a proposal where AI or a person has taken bills
 * of it out since. They go on following both, each by a record of its own, so
 * that they can unfollow one and keep the other, and one notice says so.
 *
 * - `mine` is what else they follow, for a record of the other proposal.
 * - A bill that theirs went into stays with it, in whatever proposal it is.
 * - Nothing taken out is null. So is the next morning: the record no longer has
 *   the bills.
 */
export function planTakenOut(
  record: GroupRecord,
  versions: Versions,
  bills: ReadonlyMap<string, { title: string }>,
  toldApart: readonly Apart[],
  mine: readonly GroupRecord[] = []
): TakenOutPlan | null {
  const { threadLookup: lookup, uid } = record
  const goesBy = billOfRecord(record)
  if (!lookup || !goesBy) return null
  const { court } = lookup
  const stay = new Set(versions.followedWith(goesBy))
  let left = record.billIds.filter(id => !stay.has(id))
  const others: GroupRecord[] = []
  const takenOut: TakenOut[] = []
  const gone = new Set<string>()
  for (const first of new Set(left.map(versions.leadOf))) {
    const own = versions.numbersOf(first).filter(id => bills.has(id))
    if (own.length === 0) continue
    const told = toldApart.find(
      ({ bills: [a, b] }) =>
        (stay.has(a) && own.includes(b)) || (stay.has(b) && own.includes(a))
    )
    if (!told) continue
    const [lead] = own
    const now = versions.followedWith(lead)
    const taken = left.filter(id => now.includes(id))
    left = left.filter(id => !taken.includes(id))
    taken.forEach(id => gone.add(id))
    const added = record.added.filter(id => taken.includes(id))
    const theirs = mine.find(
      ({ topicName, threadLookup }) =>
        topicName !== record.topicName &&
        threadLookup?.court === court &&
        own.includes(threadLookup.billId)
    )
    const title = bills.get(versions.furthest(own))?.title ?? ""
    others.push(
      theirs
        ? {
            ...theirs,
            billIds: [...new Set([...theirs.billIds, ...taken])],
            added: [...new Set([...theirs.added, ...added])]
          }
        : {
            type: "thread",
            topicName: threadTopicName({ court, billId: lead }),
            uid,
            billIds: taken,
            added,
            threadLookup: { court, billId: lead, title }
          }
    )
    const { by, checked, why } = told
    takenOut.push({
      bills: taken.filter(id => own.includes(id)).sort(byNumber),
      title,
      path: `${proposalPath(court, lead)}#${FOLLOW_PLACE}`,
      by,
      checked,
      why
    })
  }
  if (others.length === 0) return null
  return {
    record: {
      ...record,
      billIds: record.billIds.filter(id => !gone.has(id)),
      added: record.added.filter(id => !gone.has(id))
    },
    others,
    news: {
      type: "takenOut",
      header: groupName(record),
      path: groupPath(record),
      bodyText: "",
      court: String(court),
      takenOut
    }
  }
}
