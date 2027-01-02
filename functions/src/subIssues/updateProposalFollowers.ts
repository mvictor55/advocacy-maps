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
import {
  billOfRecord,
  groupMovedOn,
  planMoves,
  planTakenOut,
  toldBy
} from "./plan"
import { readApart, readWithLater } from "./readBills"

/**
 * Keeps the followers of proposals (threads) up to date while they are away,
 * once a day, before the followers of sub-issues and of single bills
 * (updateSubIssueFollowers.ts, updateBillFollowers.ts).
 *
 * - **A bill that joins a proposal**, because its text is nearly the same, is
 *   followed for them. Nothing is sent: its first news says that it is part of
 *   the proposal they follow.
 * - **A bill that AI or a person takes out** is another proposal from then on.
 *   They go on following both, and one notice says so, with a link to unfollow.
 * - **A bill that is replaced** by a new draft, or attached to another bill,
 *   takes its followers along: the bill it went into is followed for them, and
 *   one notice names the bill that moved, says what happened and has a link to
 *   unfollow. Where a House and a Senate bill of one proposal went into
 *   different bills, they follow both.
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
    ...new Set(
      found.flatMap(record => {
        const first = billOfRecord(record)
        return first ? [...record.billIds, first] : record.billIds
      })
    )
  ])
  const versions = readVersions(bills)
  const toldApart = await readApart(court, bills)
  const titleOf = (id: string) => bills.get(id)?.title ?? ""

  const behind = new Set(
    found
      .filter(
        record =>
          planTakenOut(record, versions, bills, toldApart) ||
          planMoves(record, versions, bills, new Set())
      )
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
    const threads = groups.filter(({ type }) => type === "thread")
    const before = new Set(threads.map(({ topicName }) => topicName))

    // First each proposal by itself: a record they have takes the bills that
    // were taken out of another, and a new one is made where there is none.
    const records = new Map(threads.map(each => [each.topicName, each]))
    const changed = new Set<string>()
    for (const { topicName } of threads) {
      const plan = planTakenOut(
        records.get(topicName)!,
        versions,
        bills,
        toldApart,
        [...records.values()]
      )
      if (!plan) continue
      for (const record of [plan.record, ...plan.others]) {
        records.set(record.topicName, record)
        changed.add(record.topicName)
      }
      writes.push(tells(uid, plan.news))
    }

    for (const record of records.values()) {
      const plan = planMoves(record, versions, bills, follows)
      const now = plan?.record ?? record
      if (plan || changed.has(record.topicName)) {
        const { topicName, billIds, added } = now
        const ref = subscriptionsOf(uid).doc(topicName)
        writes.push(batch =>
          before.has(topicName)
            ? // An update, so that one they unfollowed a moment ago stays gone.
              batch.update(ref, { billIds, added })
            : batch.set(ref, now)
        )
      }
      if (!plan) continue
      for (const { topicName, billId } of plan.follow) {
        follows.add(topicName)
        writes.push(followsBill(uid, court, topicName, billId))
      }
      const told = toldBy(upToDate)
      const news = groupMovedOn(
        record,
        plan.moves.filter(move => !told(move)),
        titleOf
      )
      if (news) writes.push(tells(uid, news))
      upToDate.push(now)
    }
    await commit(writes)
  }

  console.log(`Brought ${behind.size} followers of proposals up to date`)
}
