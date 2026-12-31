import { onSchedule } from "firebase-functions/v2/scheduler"
import { chunk, groupBy } from "lodash"
import { issueUpdatesEnabled } from "../environment"
import { db, Timestamp } from "../firebase"
import {
  courtOfGroup,
  currentGeneralCourt,
  goesBySubIssues,
  GroupRecord,
  homesOf,
  IssueName,
  placesInProposal,
  readPicks,
  readVersions,
  subIssueOf,
  subIssueToFollow,
  subIssueTopicName
} from "../shared"
import { BATCH, followersOf } from "./followers"
import { PlacedBill, planFollower, recordFor } from "./plan"
import { readWithLater } from "./readBills"
import { tellBiggerBillFollowers } from "./tellBiggerBillFollowers"
import { updateProposalFollowers } from "./updateProposalFollowers"

/**
 * Keeps the followers of sub-issues up to date while they are away, once a
 * day, before the digests go out (notifications/deliverNotifications.ts).
 *
 * 1. In a new session, a reader who followed a sub-issue last session follows
 *    it, once; one they then unfollow stays so.
 * 2. Bills placed under a sub-issue since are followed for its followers, with
 *    the numbers its bills have moved to.
 * 3. The followers of a sub-issue taken off the list are told it is closed.
 *
 * A bill under two sub-issues somebody follows is told of once. The site does
 * the second for a follower who opens the page, by the same rule
 * (shared/proposalPlaces.ts). A bill under "Other ... bills" or not sorted is
 * under no sub-issue, and nobody follows it through this.
 *
 * The followers of proposals and of hearings are brought up to date straight
 * after, by the same schedule (updateProposalFollowers.ts), and then told of
 * bigger bills their proposals are in (tellBiggerBillFollowers.ts).
 *
 * It runs only where the server-side switch is on (environment.ts). Off, it
 * reads and writes nothing.
 */

const readSessionBills = async (court: number) => {
  const found = await db
    .collection(`generalCourts/${court}/bills`)
    .select("id", "content.Title", "subIssues")
    .get()
  return found.docs.map(doc => ({
    id: doc.id,
    title: String(doc.get("content.Title") ?? "").trim(),
    picked: readPicks(doc.get("subIssues"))
  }))
}

/**
 * The bills under each sub-issue of some issues: every bill of the proposals
 * that have it, whichever committee has them, and those they went into since
 * (placesInProposal). A bill can be under several.
 */
const readPlaced = async (court: number, issues: IssueName[]) => {
  const placed = new Map<number, PlacedBill[]>()
  if (issues.length === 0) return placed
  const sorted: string[] = []
  for (const bill of await readSessionBills(court))
    if ((await homesOf(court, bill)).some(issue => issues.includes(issue)))
      sorted.push(bill.id)
  const bills = await readWithLater(court, sorted)
  const versions = readVersions(bills)
  const titleOf = (id: string) => bills.get(id)?.title ?? ""
  for (const id of bills.keys())
    for (const { issue, part } of await placesInProposal(
      court,
      versions,
      id,
      id => bills.get(id)
    ))
      if (issues.includes(issue))
        placed.set(part, [
          ...(placed.get(part) ?? []),
          { id, title: titleOf(id) }
        ])
  return placed
}

export async function updateFollowers(court = currentGeneralCourt) {
  if (!issueUpdatesEnabled()) {
    console.log("ISSUE_UPDATES is not on for this project; nothing to do")
    return
  }
  if (!goesBySubIssues(court)) {
    console.log(`The ${court}th session goes by hearings; nothing to do`)
    return
  }
  const [last, now] = await Promise.all([
    followersOf(`sub-issue-${court - 1}-`),
    followersOf(`sub-issue-${court}-`)
  ])
  const topicsByUser = new Map(
    Object.entries(groupBy(now, f => f.record.uid)).map(([uid, records]) => [
      uid,
      new Set(records.map(f => f.record.topicName))
    ])
  )

  type Work = { record: GroupRecord; carried: boolean }
  const work = new Map<string, Work[]>()
  const add = (uid: string, item: Work) =>
    work.set(uid, [...(work.get(uid) ?? []), item])
  const marks = new Map<string, FirebaseFirestore.DocumentReference[]>()

  for (const { record } of now) add(record.uid, { record, carried: false })
  for (const { ref, record } of last) {
    if ((record.carriedTo ?? 0) >= court) continue
    const { uid } = record
    marks.set(uid, [...(marks.get(uid) ?? []), ref])
    const subIssue = subIssueToFollow(record.subIssueLookup!.subIssueId)
    if (!subIssue) continue
    const topics = topicsByUser.get(uid) ?? new Set<string>()
    const topicName = subIssueTopicName(court, subIssue.id)
    // Followed already.
    if (topics.has(topicName)) continue
    topicsByUser.set(uid, topics.add(topicName))
    add(uid, { record: recordFor(uid, court, subIssue), carried: true })
  }
  if (work.size === 0 && marks.size === 0) return

  const issues = [
    ...new Set(
      [...work.values()].flat().flatMap(({ record }) => {
        const listed = subIssueOf(record.subIssueLookup!.subIssueId)
        return listed ? [listed.issue] : []
      })
    )
  ]
  const placed = await readPlaced(court, issues)

  for (const uid of new Set([...work.keys(), ...marks.keys()])) {
    // One reader's trouble does not cost the rest their update.
    try {
      await updateFollower(uid, work.get(uid) ?? [], marks.get(uid) ?? [])
    } catch (error) {
      console.error(`Could not update the sub-issues of ${uid}`, error)
    }
  }

  async function updateFollower(
    uid: string,
    items: Work[],
    carriedFrom: FirebaseFirestore.DocumentReference[]
  ) {
    const subscriptions = db.collection(`users/${uid}/activeTopicSubscriptions`)
    const mine = (await subscriptions.get()).docs
    const follows = new Set(mine.map(doc => doc.id))
    // The bills of the proposals and hearings they follow: they have heard of
    // those there (updateProposalFollowers.ts), and are not told twice.
    const told = new Set(
      mine
        .map(doc => doc.data() as GroupRecord)
        .filter(
          group =>
            (group.type === "thread" || group.type === "hearing") &&
            courtOfGroup(group) === court
        )
        .flatMap(group => group.billIds ?? [])
    )
    const writes: ((batch: FirebaseFirestore.WriteBatch) => void)[] = []
    for (const { record, carried } of items) {
      const { subIssueId } = record.subIssueLookup!
      const plan = planFollower(
        record,
        subIssueToFollow(subIssueId),
        placed.get(subIssueId) ?? [],
        follows,
        carried,
        told
      )
      if (!plan) continue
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
      const { record: next, news } = plan
      // Another sub-issue they follow can have the same bill.
      next?.billIds.forEach(id => told.add(id))
      writes.push(batch =>
        next
          ? batch.set(subscriptions.doc(record.topicName), next)
          : batch.delete(subscriptions.doc(record.topicName))
      )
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
    for (const ref of carriedFrom)
      writes.push(batch => batch.update(ref, { carriedTo: court }))
    for (const group of chunk(writes, BATCH)) {
      const batch = db.batch()
      group.forEach(write => write(batch))
      await batch.commit()
    }
  }

  console.log(`Brought ${work.size} followers of sub-issues up to date`)
}

export const updateSubIssueFollowers = onSchedule(
  {
    schedule: "17 8 * * *", // 8:17 AM every day, before the 9:47 digests
    timeZone: "America/New_York",
    memory: "1GiB",
    timeoutSeconds: 540
  },
  async () => {
    // Sub-issues first: the second leaves out what the first has told. One's
    // trouble does not cost the others' followers their update.
    let failed: unknown
    try {
      await updateFollowers()
    } catch (error) {
      failed = error
    }
    try {
      await updateProposalFollowers()
    } catch (error) {
      failed ??= error
    }
    await tellBiggerBillFollowers()
    if (failed) throw failed
  }
)
