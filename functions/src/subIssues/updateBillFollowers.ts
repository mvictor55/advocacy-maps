import { groupBy } from "lodash"
import { issueUpdatesEnabled } from "../environment"
import { RECENT_DAYS } from "../notifications/billChanges"
import {
  billTopicName,
  currentGeneralCourt,
  FOLLOW_PLACE,
  Move,
  readVersions
} from "../shared"
import {
  asGroup,
  commit,
  followersOf,
  followsBill,
  tells,
  Write
} from "./followers"
import { movedOnNews } from "./plan"
import { readWithLater } from "./readBills"

const DAY = 24 * 60 * 60 * 1000

/** How late a line can come onto the Legislature's record: one dated a few days
 * before somebody followed the bill can still be news to them. */
const LATE_DAYS = 7

/** What someone who follows one bill by itself has. */
type OwnBill = {
  uid: string
  billLookup: { billId: string; court: number }
  /** The bills they were moved along to from it. */
  movedTo?: string[]
}

/**
 * Moves the followers of a single bill along with it when it is replaced or
 * attached, once a day, after the followers of proposals and of sub-issues
 * (updateProposalFollowers.ts, updateSubIssueFollowers.ts). They get the same
 * one notice. They are not given the bill's match in the other chamber: they
 * follow the bill, and not the proposal.
 *
 * - A bill they follow through a proposal or a sub-issue is left to those jobs.
 * - Only a move made since they followed the bill, and in the last month,
 *   counts. Whoever follows a bill long after it was replaced has seen that on
 *   its page.
 * - The bills they were moved along to are kept on the record, so that one they
 *   unfollow stays so. What becomes of those is told by their own records.
 *
 * It runs only where the server-side switch is on (environment.ts). Off, it
 * reads and writes nothing.
 */
export async function updateBillFollowers(
  court = currentGeneralCourt,
  now = Date.now()
) {
  if (!issueUpdatesEnabled()) {
    console.log("ISSUE_UPDATES is not on for this project; nothing to do")
    return
  }
  const [followed, ...grouped] = await Promise.all([
    followersOf(`bill-${court}-`),
    followersOf(`thread-${court}-`),
    followersOf(`sub-issue-${court}-`)
  ])
  const through = new Set(
    grouped.flat().flatMap(({ record }) => {
      const { uid, billIds } = asGroup(record)
      return billIds.map(id => `${uid} ${id}`)
    })
  )
  const own = followed
    .map(({ ref, since, record }) => ({
      ref,
      since,
      record: record as unknown as OwnBill
    }))
    .filter(
      ({ record: { uid, billLookup } }) =>
        !through.has(`${uid} ${billLookup.billId}`)
    )
  if (own.length === 0) return

  const bills = await readWithLater(court, [
    ...new Set(own.map(({ record }) => record.billLookup.billId))
  ])
  const versions = readVersions(bills)
  const titleOf = (id: string) => bills.get(id)?.title ?? ""

  /** Where a bill went that its follower has not been moved along to. */
  const movesOf = ({ since, record }: (typeof own)[number]) => {
    const from = new Date(
      Math.max(since - LATE_DAYS * DAY, now - RECENT_DAYS * DAY)
    )
    const day = from.toISOString().slice(0, 10)
    const known = [...(record.movedTo ?? [])]
    const moves: Move[] = []
    const reached = [record.billLookup.billId]
    for (let at = 0; at < reached.length; at++)
      for (const move of versions.movesFrom(reached[at])) {
        const { to, date } = move
        if (!bills.has(to) || known.includes(to)) continue
        if (!date || date.slice(0, 10) < day) continue
        moves.push(move)
        known.push(to)
        reached.push(to)
      }
    return moves
  }

  const follows = new Set(
    followed.map(({ record }) => `${record.uid} ${record.topicName}`)
  )
  let told = 0
  for (const [uid, records] of Object.entries(
    groupBy(own, ({ record }) => record.uid)
  )) {
    const writes: Write[] = []
    // Two they follow can go into one bill, and a bill they were moved along to
    // can move again: each move is told of once.
    const seen = new Set<string>()
    for (const each of records) {
      const moves = movesOf(each)
      if (moves.length === 0) continue
      const { ref, record } = each
      const { billId } = record.billLookup
      const to = moves.map(move => move.to)
      for (const id of to) {
        const topicName = billTopicName(court, id)
        if (follows.has(`${uid} ${topicName}`)) continue
        follows.add(`${uid} ${topicName}`)
        writes.push(followsBill(uid, court, topicName, id))
      }
      // An update, so that one they unfollowed a moment ago stays gone.
      writes.push(batch =>
        batch.update(ref, { movedTo: [...(record.movedTo ?? []), ...to] })
      )
      const news = movedOnNews(
        {
          group: "bill",
          header: titleOf(billId),
          court: String(court),
          path:
            to.length === 1
              ? `/bills/${court}/${to[0]}#${FOLLOW_PLACE}`
              : "/edit-profile/following"
        },
        moves.filter(({ from, to }) => !seen.has(`${from} ${to}`)),
        titleOf
      )
      moves.forEach(({ from, to }) => seen.add(`${from} ${to}`))
      if (!news) continue
      writes.push(tells(uid, news))
      told++
    }
    // One reader's trouble does not cost the rest their update.
    try {
      await commit(writes)
    } catch (error) {
      console.error(`Could not update the bills of ${uid}`, error)
    }
  }
  console.log(`Moved ${told} followers of single bills along`)
}
