import { onSchedule } from "firebase-functions/v2/scheduler"
import { chunk, groupBy, memoize } from "lodash"
import { issueUpdatesEnabled } from "../environment"
import { db, Timestamp } from "../firebase"
import {
  courtOfGroup,
  currentGeneralCourt,
  goesBySubIssues,
  GroupRecord,
  homeOf,
  ISSUE_COMMITTEES,
  IssueName,
  ISSUES,
  lineageReach,
  onwardLinks,
  placeUnder,
  subIssueFrom,
  subIssueOf,
  subIssueTopicName
} from "../shared"
import { BATCH, followersOf, Subscription } from "./followers"
import { PlacedBill, planFollower, recordFor } from "./plan"
import { readWithLater } from "./readBills"
import { updateProposalFollowers } from "./updateProposalFollowers"

/**
 * Keeps the followers of sub-issues up to date while they are away, once a
 * day, before the digests go out (notifications/deliverNotifications.ts).
 *
 * 1. In a new session, a reader who followed a sub-issue last session, or a
 *    hearing one stands for, follows the sub-issue, once; one they then
 *    unfollow stays so.
 * 2. Bills placed under a sub-issue since are followed for its followers, with
 *    the numbers its bills have moved to.
 * 3. The followers of a sub-issue taken off the list are told it is closed.
 *
 * The site does the second for a follower who opens the page, by the same
 * rule (shared/subIssues.ts). A bill under "Other ... bills" or not sorted is
 * under no sub-issue, and nobody follows it through this.
 *
 * The followers of proposals and of hearings are brought up to date straight
 * after, by the same schedule (updateProposalFollowers.ts).
 *
 * It runs only where the server-side switch is on (environment.ts). Off, it
 * reads and writes nothing.
 */

type SessionBill = PlacedBill & { committee: string | null }

const readSessionBills = async (court: number): Promise<SessionBill[]> => {
  const found = await db
    .collection(`generalCourts/${court}/bills`)
    .select("id", "content.Title", "currentCommittee.id")
    .get()
  return found.docs.map(doc => ({
    id: doc.id,
    title: String(doc.get("content.Title") ?? "").trim(),
    committee: doc.get("currentCommittee.id") ?? null
  }))
}

/** The bills some hearings heard, by hearing. */
const readHeard = async (hearings: number[]) => {
  const heard = new Map<number, PlacedBill[]>()
  for (const group of chunk(hearings, 100)) {
    const docs = await db.getAll(
      ...group.map(id => db.doc(`events/hearing-${id}`))
    )
    docs.forEach((doc, i) => {
      const agendas = (doc.get("content.HearingAgendas") ?? []) as {
        DocumentsInAgenda?: { BillNumber?: string; Title?: string }[] | null
      }[]
      heard.set(
        group[i],
        agendas.flatMap(agenda =>
          (agenda.DocumentsInAgenda ?? []).flatMap(({ BillNumber, Title }) =>
            BillNumber ? [{ id: BillNumber, title: Title ?? "" }] : []
          )
        )
      )
    })
  }
  return heard
}

/**
 * The bills under each sub-issue of some issues: those that belong to the
 * issue by their subject, whichever committee has them (homeOf), and the rest
 * of what its own committees have now, and then the numbers the record sends
 * them on to. A number is under one sub-issue at most: its own, or
 * that of the first bill sent on to it.
 */
const readPlaced = async (court: number, issues: IssueName[]) => {
  const placed = new Map<number, PlacedBill[]>()
  if (issues.length === 0) return placed
  const bills = await readSessionBills(court)
  const homes = new Map<string, string | null>()
  for (const bill of bills) homes.set(bill.id, await homeOf(court, bill))
  for (const issue of issues) {
    const committees: readonly string[] = ISSUE_COMMITTEES[issue]
    const own = bills.filter(
      ({ id, committee }) =>
        (homes.get(id) ??
          (committee !== null && committees.includes(committee) && issue)) ===
        issue
    )
    const where = await placeUnder(court, issue, own, readHeard)
    const later = await readWithLater(court, [...where.keys()])
    const reach = memoize(lineageReach(later, onwardLinks))
    const titles = new Map([
      ...[...later].map(([id, { title }]) => [id, title] as const),
      ...own.map(({ id, title }) => [id, title] as const)
    ])
    const under = new Map(where)
    for (const [id, part] of where)
      for (const number of reach(id))
        if (!under.has(number) && titles.has(number)) under.set(number, part)
    for (const [id, part] of under)
      placed.set(part, [
        ...(placed.get(part) ?? []),
        { id, title: titles.get(id) ?? "" }
      ])
  }
  return placed
}

/** The sub-issue that goes on from what a record of last session's follows:
 * the sub-issue itself, or the one that stands for the hearing. */
const goesOnAs = ({ hearingLookup, subIssueLookup }: Subscription) =>
  subIssueLookup
    ? subIssueOf(subIssueLookup.subIssueId)
    : hearingLookup && subIssueFrom(hearingLookup.hearingId)

export async function updateFollowers(court = currentGeneralCourt) {
  if (!issueUpdatesEnabled()) {
    console.log("ISSUE_UPDATES is not on for this project; nothing to do")
    return
  }
  if (!ISSUES.some(issue => goesBySubIssues(court, issue.key))) {
    console.log(`The ${court}th session goes by hearings; nothing to do`)
    return
  }
  const [hearings, before, now] = await Promise.all([
    followersOf(`hearing-${court - 1}-`),
    followersOf(`sub-issue-${court - 1}-`),
    followersOf(`sub-issue-${court}-`)
  ])
  const last = [...before, ...hearings]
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
    const subIssue = goesOnAs(record)
    if (!subIssue || !goesBySubIssues(court, subIssue.issue)) continue
    const topics = topicsByUser.get(uid) ?? new Set<string>()
    const topicName = subIssueTopicName(court, subIssue.id)
    // Followed already, or drawn from two hearings they followed.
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
        subIssueOf(subIssueId),
        placed.get(subIssueId) ?? [],
        follows,
        carried,
        told
      )
      if (!plan) continue
      for (const { topicName, billId } of plan.follow) {
        // Two sub-issues do not hold one bill, but a reader's list is theirs.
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
    // trouble does not cost the other's followers their update.
    let failed: unknown
    try {
      await updateFollowers()
    } catch (error) {
      failed = error
    }
    await updateProposalFollowers()
    if (failed) throw failed
  }
)
