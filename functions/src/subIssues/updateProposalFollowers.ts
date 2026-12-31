import { issueUpdatesEnabled } from "../environment"
import { currentGeneralCourt, GroupRecord, readVersions } from "../shared"
import {
  asGroup,
  commit,
  followedBy,
  followersOf,
  followsBill,
  subscriptionsOf,
  tells,
  Write
} from "./followers"
import { groupMovedOn, movesOn, planMoves, toldBy } from "./plan"
import { readWithLater } from "./readBills"

/**
 * Keeps the followers of proposals (threads) up to date while they are away,
 * once a day, before the followers of sub-issues and of single bills
 * (updateSubIssueFollowers.ts, updateBillFollowers.ts).
 *
 * A bill of a proposal can be replaced by a new draft, or attached to another
 * bill. Its followers move along with it: the bill it went into is followed for
 * them, and one notice names the bill that moved, says what happened and has a
 * link to unfollow. Where a House and a Senate bill of one proposal went into
 * different bills, they follow both.
 *
 * The record of each bill is read forward to the bills it leads on to, by the
 * moves the issue pages read (shared/proposals/moves.ts). The bills a new draft
 * took in beside theirs are not where their proposal went. A bill MAPLE has no
 * copy of yet is left for the day it has one, so what a reader is told of can
 * be opened.
 *
 * It runs only where the server-side switch is on (environment.ts). Off, it
 * reads and writes nothing.
 */
export async function updateProposalFollowers(court = currentGeneralCourt) {
  if (!issueUpdatesEnabled()) {
    console.log("ISSUE_UPDATES is not on for this project; nothing to do")
    return
  }
  const found = (await followersOf(`thread-${court}-`)).map(({ record }) =>
    asGroup(record)
  )
  if (found.length === 0) return

  const bills = await readWithLater(court, [
    ...new Set(found.flatMap(record => record.billIds))
  ])
  const versions = readVersions(bills)
  const titleOf = (id: string) => bills.get(id)?.title ?? ""
  const movesOf = (record: GroupRecord) =>
    movesOn(versions, bills, record.billIds)

  const behind = new Set(
    found
      .filter(record => planMoves(record, movesOf(record), new Set()))
      .map(record => record.uid)
  )
  for (const uid of behind) {
    // One reader's trouble does not cost the rest their update.
    try {
      await updateFollower(uid)
    } catch (error) {
      console.error(`Could not update the proposals of ${uid}`, error)
    }
  }

  async function updateFollower(uid: string) {
    const { follows, groups } = await followedBy(uid, court)
    const writes: Write[] = []
    const upToDate: GroupRecord[] = []
    for (const record of groups.filter(({ type }) => type === "thread")) {
      const plan = planMoves(record, movesOf(record), follows)
      if (!plan) continue
      for (const { topicName, billId } of plan.follow) {
        follows.add(topicName)
        writes.push(followsBill(uid, court, topicName, billId))
      }
      const { topicName, billIds, added } = plan.record
      // An update, so that one they unfollowed a moment ago stays gone.
      writes.push(batch =>
        batch.update(subscriptionsOf(uid).doc(topicName), { billIds, added })
      )
      const told = toldBy(upToDate)
      const news = groupMovedOn(
        record,
        plan.moves.filter(move => !told(move)),
        titleOf
      )
      if (news) writes.push(tells(uid, news))
      upToDate.push(plan.record)
    }
    await commit(writes)
  }

  console.log(`Brought ${behind.size} followers of proposals up to date`)
}
