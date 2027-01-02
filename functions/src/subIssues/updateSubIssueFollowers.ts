import { onSchedule } from "firebase-functions/v2/scheduler"
import { groupBy } from "lodash"
import { issueUpdatesEnabled } from "../environment"
import { db } from "../firebase"
import { RECENT_DAYS } from "../notifications/billChanges"
import {
  currentGeneralCourt,
  goesBySubIssues,
  GroupRecord,
  homesOf,
  IssueName,
  Move,
  placesInProposal,
  readPicks,
  readVersions,
  subIssueOf,
  subIssueToFollow,
  subIssueTopicName
} from "../shared"
import {
  commit,
  followedBy,
  followersOf,
  followsBill,
  subscriptionsOf,
  tells,
  Write
} from "./followers"
import {
  groupMovedOn,
  movesOn,
  PlacedBill,
  planFollower,
  recordFor,
  toldBy
} from "./plan"
import { readWithLater } from "./readBills"
import { tellCarriedFollowers } from "./tellCarriedFollowers"
import { updateBillFollowers } from "./updateBillFollowers"
import { updateProposalFollowers } from "./updateProposalFollowers"

/**
 * Keeps the followers of sub-issues up to date while they are away, once a
 * day, before the digests go out (notifications/deliverNotifications.ts).
 *
 * 1. In a new session, a reader who followed a sub-issue last session follows
 *    it, once; one they then unfollow stays so.
 * 2. Bills placed under a sub-issue since are followed for its followers, with
 *    the numbers its bills have moved to.
 *    One that a bill of the sub-issue went into is told of as that: a notice
 *    names the bill that moved and says what happened.
 * 3. The followers of a sub-issue taken off the list are told it is closed.
 *
 * A bill under two sub-issues somebody follows is told of once, and so is a move
 * of a proposal they follow too. The site does
 * the second for a follower who opens the page, by the same rule
 * (shared/proposalPlaces.ts). A bill under "Other ... bills" or not sorted is
 * under no sub-issue, and nobody follows it through this.
 *
 * The followers of proposals are brought up to date just before, by the same
 * schedule (updateProposalFollowers.ts), and those of single bills just after
 * (updateBillFollowers.ts). Then the followers of proposals and sub-issues are
 * told of the bills that carry those (tellCarriedFollowers.ts).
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
  if (issues.length === 0)
    return { placed, movesFrom: () => [], titleOf: () => "" }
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
  return {
    placed,
    movesFrom: (ids: string[]) => movesOn(versions, bills, ids),
    titleOf
  }
}

/** Whether a move is news, and not one read from an old record that MAPLE has
 * only now put under a sub-issue. */
const isRecent = ({ date }: Move, now: number) =>
  !date || now - Date.parse(date) <= RECENT_DAYS * 24 * 60 * 60 * 1000

export async function updateFollowers(
  court = currentGeneralCourt,
  now = Date.now()
) {
  if (!issueUpdatesEnabled()) {
    console.log("ISSUE_UPDATES is not on for this project; nothing to do")
    return
  }
  if (!goesBySubIssues(court)) {
    console.log(`The ${court}th session goes by hearings; nothing to do`)
    return
  }
  const [last, current] = await Promise.all([
    followersOf(`sub-issue-${court - 1}-`),
    followersOf(`sub-issue-${court}-`)
  ])
  const topicsByUser = new Map(
    Object.entries(groupBy(current, f => f.record.uid)).map(
      ([uid, records]) => [uid, new Set(records.map(f => f.record.topicName))]
    )
  )

  type Work = { record: GroupRecord; carried: boolean }
  const work = new Map<string, Work[]>()
  const add = (uid: string, item: Work) =>
    work.set(uid, [...(work.get(uid) ?? []), item])
  const marks = new Map<string, FirebaseFirestore.DocumentReference[]>()

  for (const { record } of current) add(record.uid, { record, carried: false })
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
  const { placed, movesFrom, titleOf } = await readPlaced(court, issues)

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
    const { follows, groups } = await followedBy(uid, court)
    // What has told them of a move, or of a bill: the proposals they follow,
    // which were brought up to date before (updateProposalFollowers.ts), and
    // each sub-issue as it is.
    const upToDate = groups.filter(({ type }) => type === "thread")
    const writes: Write[] = []
    for (const { record, carried } of items) {
      const { subIssueId } = record.subIssueLookup!
      const known = new Set(record.billIds)
      const told = toldBy(upToDate)
      const moves = carried
        ? []
        : movesFrom(record.billIds).filter(
            move => !known.has(move.to) && isRecent(move, now)
          )
      const plan = planFollower(
        record,
        subIssueToFollow(subIssueId),
        placed.get(subIssueId) ?? [],
        follows,
        carried,
        new Set([
          ...upToDate.flatMap(group => group.billIds),
          ...moves.map(move => move.to)
        ])
      )
      if (!plan) continue
      for (const { topicName, billId } of plan.follow) {
        follows.add(topicName)
        writes.push(followsBill(uid, court, topicName, billId))
      }
      const { record: next, news } = plan
      const topic = subscriptionsOf(uid).doc(record.topicName)
      writes.push(batch =>
        next ? batch.set(topic, next) : batch.delete(topic)
      )
      if (news) writes.push(tells(uid, news))
      if (!next) continue
      const moved = groupMovedOn(
        next,
        moves.filter(move => next.billIds.includes(move.to) && !told(move)),
        titleOf
      )
      if (moved) writes.push(tells(uid, moved))
      // Another sub-issue they follow can have the same bills.
      upToDate.push(next)
    }
    for (const ref of carriedFrom)
      writes.push(batch => batch.update(ref, { carriedTo: court }))
    await commit(writes)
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
    // In this order, each leaves out what the ones before have told. One's
    // trouble does not cost the others' followers their update.
    let failed: unknown
    for (const update of [
      updateProposalFollowers,
      updateFollowers,
      updateBillFollowers,
      () => tellCarriedFollowers()
    ])
      try {
        await update()
      } catch (error) {
        failed ??= error
      }
    if (failed) throw failed
  }
)
