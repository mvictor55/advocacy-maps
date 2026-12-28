import { chunk, memoize } from "lodash"
import { issueUpdatesEnabled } from "../environment"
import { db, Timestamp } from "../firebase"
import {
  courtOfGroup,
  currentGeneralCourt,
  GROUP_TYPES,
  GroupRecord,
  lineageReach,
  onwardLinks
} from "../shared"
import { BATCH, followersOf } from "./followers"
import { PlacedBill, planNumbers } from "./plan"
import { readWithLater } from "./readBills"

/**
 * Keeps the followers of proposals (threads) and of hearings up to date
 * while they are away, once a day, straight after the followers of
 * sub-issues (updateSubIssueFollowers.ts).
 *
 * A proposal moves on under new bill numbers: a committee's new draft, a
 * substitute, the bill it was folded into. The record of each bill a reader
 * follows it by is read forward to the numbers that record sends it on to,
 * by the lineage the issue pages read (shared/lineage.ts). Numbers the
 * reader's record did not have are followed for them, and they are told
 * once, whatever else of theirs gained the same number.
 *
 * Only where the record sends a bill on ("Accompanied a new draft, see
 * H4746", "Accompanied S43"): the bills a new draft took in beside theirs
 * are not where their proposal moved to. Those join when the follower opens
 * the page, which brings its followers up to date too
 * (components/shared/FollowingQueries.tsx). A number MAPLE has no copy of
 * yet is left for the day it has one, so what a reader is told of can be
 * opened.
 *
 * It runs only where the server-side switch is on (environment.ts). Off, it
 * reads and writes nothing.
 */

const asGroup = (data: FirebaseFirestore.DocumentData): GroupRecord => ({
  ...(data as GroupRecord),
  billIds: data.billIds ?? [],
  added: data.added ?? []
})

export async function updateProposalFollowers(court = currentGeneralCourt) {
  if (!issueUpdatesEnabled()) {
    console.log("ISSUE_UPDATES is not on for this project; nothing to do")
    return
  }
  const found = [
    ...(await followersOf(`thread-${court}-`)),
    ...(await followersOf(`hearing-${court}-`))
  ].map(({ record }) => asGroup(record))
  if (found.length === 0) return

  const bills = await readWithLater(court, [
    ...new Set(found.flatMap(record => record.billIds))
  ])
  const reach = memoize(lineageReach(bills, onwardLinks))
  /** The bills a record's own were sent on to, of those MAPLE has. */
  const numbersOf = (record: GroupRecord): PlacedBill[] =>
    [...new Set(record.billIds.flatMap(reach))].flatMap(id => {
      const bill = bills.get(id)
      return bill ? [{ id, title: bill.title }] : []
    })

  const behind = new Set(
    found
      .filter(record => planNumbers(record, numbersOf(record), new Set()))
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
    const subscriptions = db.collection(`users/${uid}/activeTopicSubscriptions`)
    const mine = (await subscriptions.get()).docs
    const follows = new Set(mine.map(doc => doc.id))
    // Everything of theirs this session that stands for many bills, as it is
    // now: the sub-issues' job has just run.
    let groups = mine
      .map(doc => asGroup(doc.data()))
      .filter(
        group =>
          (GROUP_TYPES as readonly string[]).includes(group.type) &&
          courtOfGroup(group) === court
      )
    const writes: ((batch: FirebaseFirestore.WriteBatch) => void)[] = []
    // Proposals before hearings: where both gained a number, the proposal's
    // news says more.
    for (const type of ["thread", "hearing"] as const) {
      for (const record of groups.filter(group => group.type === type)) {
        const { topicName } = record
        const held = new Set(
          groups
            .filter(group => group.topicName !== topicName)
            .flatMap(group => group.billIds)
        )
        const plan = planNumbers(record, numbersOf(record), follows, held)
        if (!plan) continue
        const { billIds, added } = plan.record
        groups = groups.map(group =>
          group.topicName === topicName ? plan.record : group
        )
        for (const { topicName, billId } of plan.follow) {
          follows.add(topicName)
          writes.push(batch =>
            batch.set(subscriptions.doc(topicName), {
              topicName,
              uid,
              billLookup: { billId, court },
              type: "bill"
            })
          )
        }
        // An update, so that one they unfollowed a moment ago stays gone.
        writes.push(batch =>
          batch.update(subscriptions.doc(topicName), { billIds, added })
        )
        const { news } = plan
        if (news)
          writes.push(batch =>
            batch.create(
              db.collection(`users/${uid}/userNotificationFeed`).doc(),
              {
                uid,
                notification: {
                  ...news,
                  timestamp: Timestamp.now(),
                  delivered: false
                },
                createdAt: Timestamp.now()
              }
            )
          )
      }
    }
    for (const group of chunk(writes, BATCH)) {
      const batch = db.batch()
      group.forEach(write => write(batch))
      await batch.commit()
    }
  }

  console.log(
    `Brought ${behind.size} followers of proposals and hearings up to date`
  )
}
