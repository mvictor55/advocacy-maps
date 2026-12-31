import {
  collection,
  deleteDoc,
  doc,
  DocumentData,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  where,
  writeBatch
} from "firebase/firestore"
import {
  billTopicName,
  courtOfGroup,
  GROUP_TYPES,
  GroupRecord,
  SubIssueLookup,
  subIssueTopicName,
  ThreadLookup
} from "../../functions/src/shared"
import { BallotQuestion, Bill } from "../db"
import { firestore } from "../firebase"

export { billTopicName }
export type { GroupRecord }

function getTopicRef(uid: string | undefined, topicName: string) {
  return doc(
    collection(firestore, `/users/${uid}/activeTopicSubscriptions/`),
    topicName
  )
}

export const profileTopicName = (profileId: string) => `testimony-${profileId}`
export const ballotQuestionTopicName = (court: number, id: string) =>
  `ballot-question-${court}-${id}`
export const conferenceTopicName = (court: number, id: string) =>
  `conference-${court}-${id}`

/** What following a conference needs to know of it. */
export type ConferenceRef = { id: string; court: number }

const billRecord = (
  uid: string | undefined,
  bill: Pick<Bill, "id" | "court">
) => ({
  topicName: billTopicName(bill.court, bill.id),
  uid,
  billLookup: {
    billId: bill.id,
    court: bill.court
  },
  type: "bill"
})

export const followBill = async (
  uid: string | undefined,
  bill: Pick<Bill, "id" | "court">
) =>
  await setDoc(
    getTopicRef(uid, billTopicName(bill.court, bill.id)),
    billRecord(uid, bill)
  )

const unfollowTopic = async (uid: string | undefined, topicName: string) =>
  await deleteDoc(getTopicRef(uid, topicName))

export const unfollowBill = async (
  uid: string | undefined,
  bill: Pick<Bill, "id" | "court">
) => await unfollowTopic(uid, billTopicName(bill.court, bill.id))

export const followsBill = (
  uid: string | undefined,
  bill: Pick<Bill, "id" | "court">
) => followsTopic(uid, billTopicName(bill.court, bill.id))

export const followProfile = async (
  uid: string | undefined,
  profileId: string
) => {
  const topicName = profileTopicName(profileId)
  await setDoc(getTopicRef(uid, topicName), {
    topicName,
    uid,
    userLookup: { profileId },
    type: "testimony"
  })
}

export const unfollowProfile = async (
  uid: string | undefined,
  profileId: string
) => await unfollowTopic(uid, profileTopicName(profileId))

export const followBallotQuestion = async (
  uid: string | undefined,
  ballotQuestion: Pick<BallotQuestion, "id" | "court">
) => {
  const topicName = ballotQuestionTopicName(
    ballotQuestion.court,
    ballotQuestion.id
  )
  await setDoc(getTopicRef(uid, topicName), {
    topicName,
    uid,
    ballotQuestionLookup: {
      ballotQuestionId: ballotQuestion.id,
      court: ballotQuestion.court
    },
    type: "ballotQuestion"
  })
}

export const unfollowBallotQuestion = async (
  uid: string | undefined,
  ballotQuestion: Pick<BallotQuestion, "id" | "court">
) =>
  await unfollowTopic(
    uid,
    ballotQuestionTopicName(ballotQuestion.court, ballotQuestion.id)
  )

export const followConference = async (
  uid: string | undefined,
  conference: ConferenceRef
) => {
  const topicName = conferenceTopicName(conference.court, conference.id)
  await setDoc(getTopicRef(uid, topicName), {
    topicName,
    uid,
    conferenceLookup: {
      conferenceId: conference.id,
      court: conference.court
    },
    type: "conference"
  })
}

export const unfollowConference = async (
  uid: string | undefined,
  conference: ConferenceRef
) =>
  await unfollowTopic(uid, conferenceTopicName(conference.court, conference.id))

export const followsTopic = async (
  uid: string | undefined,
  topicName: string
) => !!uid && (await getDoc(getTopicRef(uid, topicName))).exists()

/**
 * Following many bills as one thing: a proposal (the bills with one text, and
 * those they go on to) or a sub-issue (the bills placed under it,
 * functions/src/shared/subIssues.ts).
 *
 * MAPLE sends updates by bill number, so following one follows each of its
 * numbers as a bill, and keeps a record of its own saying what was followed
 * and which numbers it added. A number the reader already followed is left as
 * theirs: unfollowing takes away only the numbers the record added. A number
 * two records hold, as a proposal's and its sub-issue's do, stays while either
 * is followed: it passes to the other when the one that added it goes.
 *
 * When a group gains a number, catchUp adds it; the page calls that for a
 * follower who opens it. While the follower is away, a job on the server
 * (functions/src/subIssues) adds a sub-issue's new bills, and the bills that
 * followed ones went into, and tells the follower.
 */
export type GroupType = GroupRecord["type"]

type Group = {
  type: GroupType
  topicName: string
  court: number
  /** What the profile's list needs to show and link it. */
  lookup: Record<string, unknown>
  billIds: string[]
}

const recordOf = (uid: string, group: Group, added: string[]) => ({
  topicName: group.topicName,
  uid,
  [`${group.type}Lookup`]: group.lookup,
  billIds: group.billIds,
  added,
  type: group.type
})

/** Everything a reader follows, by topic. */
const subscriptionsOf = async (uid: string) => {
  const found = await getDocs(
    query(
      collection(firestore, `/users/${uid}/activeTopicSubscriptions/`),
      where("uid", "==", uid)
    )
  )
  return new Map(found.docs.map(d => [d.id, d.data()]))
}

/** Follows the bills given that the reader does not follow yet, and records
 * the group with them added to those it had added before. */
const addToGroup = async (
  uid: string,
  group: Group,
  ids: string[],
  before: string[] = []
) => {
  const mine = await subscriptionsOf(uid)
  const added = ids.filter(id => !mine.has(billTopicName(group.court, id)))
  const batch = writeBatch(firestore)
  for (const id of added)
    batch.set(
      getTopicRef(uid, billTopicName(group.court, id)),
      billRecord(uid, { court: group.court, id })
    )
  batch.set(
    getTopicRef(uid, group.topicName),
    recordOf(uid, group, [...before, ...added])
  )
  await batch.commit()
}

const unfollowGroup = async (
  uid: string,
  { topicName, court }: Pick<Group, "topicName" | "court">
) => {
  const mine = await subscriptionsOf(uid)
  const added = (mine.get(topicName)?.added ?? []) as string[]
  const others = [...mine.values()].filter(
    d =>
      (GROUP_TYPES as readonly string[]).includes(d.type) &&
      d.topicName !== topicName &&
      d[`${d.type}Lookup`]?.court === court
  ) as GroupRecord[]
  const passed = new Map<GroupRecord, string[]>()
  const batch = writeBatch(firestore)
  for (const id of added) {
    const heir = others.find(other => other.billIds.includes(id))
    if (heir) passed.set(heir, [...(passed.get(heir) ?? []), id])
    else batch.delete(getTopicRef(uid, billTopicName(court, id)))
  }
  for (const [heir, ids] of passed)
    batch.set(getTopicRef(uid, heir.topicName), {
      ...heir,
      added: [...heir.added, ...ids]
    })
  batch.delete(getTopicRef(uid, topicName))
  await batch.commit()
}

/**
 * Brings a followed group up to date: follows the bill numbers it has gained
 * since it was followed, and returns them. Returns none where the group isn't
 * followed or has not moved.
 */
const catchUpGroup = async (uid: string, group: Group): Promise<string[]> => {
  const record = (await getDoc(getTopicRef(uid, group.topicName))).data()
  if (!record) return []
  const known = (record.billIds ?? []) as string[]
  const gained = group.billIds.filter(id => !known.includes(id))
  if (gained.length === 0) return []
  await addToGroup(uid, group, gained, (record.added ?? []) as string[])
  return gained
}

/** A proposal (functions/src/shared/proposals), as following it needs it: its
 * own bills, and all that a follower gets news of, which has the bills those
 * went into too. */
export type ThreadRef = ThreadLookup & { own: string[]; billIds: string[] }

export const threadTopicName = (thread: Pick<ThreadRef, "court" | "billId">) =>
  `thread-${thread.court}-${thread.billId}`

const threadGroup = (
  { own, billIds, ...lookup }: ThreadRef,
  topicName: string
): Group => ({
  type: "thread",
  topicName,
  court: lookup.court,
  lookup,
  billIds
})

/** The records a reader follows a proposal by. Its own is named by its first
 * bill; one from before proposals were made from their text is named by a
 * hearing, and by any of its bills. Then those of the proposals before it: a
 * bill of theirs went into this one, and their followers moved along with it. */
const threadRecords = (
  mine: Map<string, DocumentData>,
  { court, billId, own }: Pick<ThreadRef, "court" | "billId" | "own">
) => {
  const threads = [...mine.values()].filter(
    ({ type, threadLookup }) =>
      type === "thread" && threadLookup?.court === court
  )
  const itself = threads.filter(
    ({ topicName, threadLookup }) =>
      topicName === threadTopicName({ court, billId }) ||
      own.includes(threadLookup.billId)
  )
  const before = threads.filter(
    record =>
      !itself.includes(record) &&
      ((record.billIds ?? []) as string[]).some(id => own.includes(id))
  )
  return [...itself, ...before]
}

/** The topic a reader follows a proposal under: that of the record they have
 * or, where they have none, the one a new record gets. */
export const threadTopicOf = async (
  uid: string | undefined,
  thread: ThreadRef
): Promise<string> =>
  (uid && threadRecords(await subscriptionsOf(uid), thread)[0]?.topicName) ||
  threadTopicName(thread)

export const followThread = async (
  uid: string | undefined,
  thread: ThreadRef
) => {
  if (uid)
    await addToGroup(
      uid,
      threadGroup(thread, threadTopicName(thread)),
      thread.billIds
    )
}

/** Whether someone follows a proposal already: itself, or through a sub-issue
 * that holds `now`, the bill that has its idea, and gains the ones it goes on
 * to. Following a bill of it on its own is not that. */
export const followsThread = async (
  uid: string | undefined,
  thread: ThreadRef,
  now: string
) => {
  if (!uid) return false
  const mine = await subscriptionsOf(uid)
  if (threadRecords(mine, thread).length > 0) return true
  return [...mine.values()].some(
    d =>
      (GROUP_TYPES as readonly string[]).includes(d.type) &&
      courtOfGroup(d as GroupRecord) === thread.court &&
      ((d.billIds ?? []) as string[]).includes(now)
  )
}

/** Unfollows a proposal, by the topic it is followed under. */
export const unfollowThread = async (
  uid: string | undefined,
  { court, topicName }: { court: number; topicName: string }
) => {
  if (uid) await unfollowGroup(uid, { topicName, court })
}

/** Unfollows a proposal by every record that follows it, those of the proposals
 * that went into it too: it is where they are now. */
export const unfollowThreads = async (
  uid: string | undefined,
  thread: ThreadRef
) => {
  if (!uid) return
  for (const { topicName } of threadRecords(await subscriptionsOf(uid), thread))
    await unfollowGroup(uid, { topicName, court: thread.court })
}

/** Brings the record of a proposal up to date. One of a proposal before it is
 * left to the job on the server, which reads where that one's bills went. */
export const catchUpThread = async (
  uid: string | undefined,
  thread: ThreadRef,
  topicName = threadTopicName(thread)
) => {
  if (!uid) return []
  const record = (await getDoc(getTopicRef(uid, topicName))).data()
  const itself =
    topicName === threadTopicName(thread) ||
    thread.own.includes(record?.threadLookup?.billId)
  return itself ? catchUpGroup(uid, threadGroup(thread, topicName)) : []
}

/** A sub-issue from the 195th session on, with every bill number its
 * proposals have now: none, early in a session. */
export type SubIssueRef = SubIssueLookup & { billIds: string[] }

const subIssueGroup = ({ billIds, ...lookup }: SubIssueRef): Group => ({
  type: "subIssue",
  topicName: subIssueTopicName(lookup.court, lookup.subIssueId),
  court: lookup.court,
  lookup,
  billIds
})

export const followSubIssue = async (
  uid: string | undefined,
  subIssue: SubIssueRef
) => {
  if (uid) await addToGroup(uid, subIssueGroup(subIssue), subIssue.billIds)
}

export const unfollowSubIssue = async (
  uid: string | undefined,
  subIssue: Pick<SubIssueRef, "court" | "subIssueId">
) => {
  if (uid)
    await unfollowGroup(uid, {
      topicName: subIssueTopicName(subIssue.court, subIssue.subIssueId),
      court: subIssue.court
    })
}

export const catchUpSubIssue = async (
  uid: string | undefined,
  subIssue: SubIssueRef
) => (uid ? catchUpGroup(uid, subIssueGroup(subIssue)) : [])

/** Calls back with the groups a reader follows, now and as they change. */
export const watchGroups = (
  uid: string,
  onChange: (groups: GroupRecord[]) => void
) =>
  onSnapshot(
    query(
      collection(firestore, `/users/${uid}/activeTopicSubscriptions/`),
      where("uid", "==", uid),
      where("type", "in", [...GROUP_TYPES])
    ),
    found => onChange(found.docs.map(d => d.data() as GroupRecord)),
    // The lists that lean on this say less without it, and still show.
    () => onChange([])
  )
