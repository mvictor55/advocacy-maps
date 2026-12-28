import { onSchedule } from "firebase-functions/v2/scheduler"
import { chunk, groupBy } from "lodash"
import { issueUpdatesEnabled } from "../environment"
import { db, Timestamp } from "../firebase"
import {
  courtOfGroup,
  currentGeneralCourt,
  GroupRecord,
  ISSUE_COMMITTEES,
  IssueName,
  placeBills,
  PRIOR_COURT,
  SUB_ISSUES,
  subIssueOf,
  subIssueTopicName,
  usesSubIssues
} from "../shared"
import { BATCH, followersOf } from "./followers"
import { PlacedBill, planFollower, recordFor } from "./plan"
import { updateProposalFollowers } from "./updateProposalFollowers"

/**
 * Keeps the followers of sub-issues up to date while they are away, once a
 * day, before the digests go out (notifications/deliverNotifications.ts).
 *
 * 1. In a new session, a reader who followed a hearing last session follows
 *    the sub-issue drawn from it, once; one they then unfollow stays so.
 * 2. Bills placed under a sub-issue since are followed for its followers.
 * 3. The followers of a sub-issue taken off the list are told it is closed.
 *
 * The site does the second for a follower who opens the page, by the same
 * rule (shared/subIssues.ts).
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

/** The bills heard last session, by hearing, for the hearings the list was
 * drawn from. */
const readHeard = async (issues: IssueName[]) => {
  const ids = SUB_ISSUES.filter(s => issues.includes(s.issue)).flatMap(
    s => s.from
  )
  const heard = new Map<number, PlacedBill[]>()
  for (const group of chunk(ids, 100)) {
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

/** The bills under each sub-issue of some issues, among those the issues'
 * committees have now. */
const readPlaced = async (court: number, issues: IssueName[]) => {
  const [bills, heard] = await Promise.all([
    readSessionBills(court),
    readHeard(issues)
  ])
  const placed = new Map<number, PlacedBill[]>()
  for (const issue of issues) {
    const committees: readonly string[] = ISSUE_COMMITTEES[issue]
    const own = bills.filter(
      b => b.committee !== null && committees.includes(b.committee)
    )
    const where = placeBills(
      court,
      own,
      heard,
      SUB_ISSUES.filter(s => s.issue === issue)
    )
    for (const { id, title } of own) {
      const under = where.get(id)
      if (under !== undefined)
        placed.set(under, [...(placed.get(under) ?? []), { id, title }])
    }
  }
  return placed
}

export async function updateFollowers(court = currentGeneralCourt) {
  if (!issueUpdatesEnabled()) {
    console.log("ISSUE_UPDATES is not on for this project; nothing to do")
    return
  }
  if (!usesSubIssues(court)) {
    console.log(`The ${court}th session goes by hearings; nothing to do`)
    return
  }
  const [last, now] = await Promise.all([
    court - 1 === PRIOR_COURT ? followersOf(`hearing-${PRIOR_COURT}-`) : [],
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
    if ((record.carriedTo ?? 0) >= court || !record.hearingLookup) continue
    const { uid } = record
    marks.set(uid, [...(marks.get(uid) ?? []), ref])
    const subIssue = subIssueOf(record.hearingLookup.hearingId)
    if (!subIssue) continue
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
        SUB_ISSUES.find(s => s.id === subIssueId),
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
