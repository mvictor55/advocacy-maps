import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  where,
  writeBatch
} from "firebase/firestore"
import { BallotQuestion, Bill } from "../db"
import { firestore } from "../firebase"

function getTopicRef(uid: string | undefined, topicName: string) {
  return doc(
    collection(firestore, `/users/${uid}/activeTopicSubscriptions/`),
    topicName
  )
}

export const billTopicName = (court: number, billId: string) =>
  `bill-${court}-${billId}`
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
 * Following many bills as one thing: a thread (one proposal across the bill
 * numbers it has had) or a sub-issue (everything one hearing heard).
 *
 * MAPLE sends updates by bill number, so following either follows each of its
 * numbers as a bill, and keeps a record of its own saying what was followed
 * and which numbers it added. A number the reader already followed is left as
 * theirs: unfollowing takes away only the numbers the record added. A number
 * two records hold, as a proposal's and its hearing's do, stays while either
 * is followed: it passes to the other when the one that added it goes.
 *
 * When a thread has moved to a new number, catchUp adds it; the page calls
 * that for a follower who opens it. Nothing adds the number while the
 * follower is away: that takes a job on the server, which does not exist yet.
 */
const GROUP_TYPES = ["thread", "hearing"] as const
export type GroupType = (typeof GROUP_TYPES)[number]

type Group = {
  type: GroupType
  topicName: string
  court: number
  /** What the profile's list needs to show and link it. */
  lookup: Record<string, unknown>
  billIds: string[]
}

/** A group's record, as it is stored. */
export type GroupRecord = {
  type: GroupType
  topicName: string
  uid: string
  billIds: string[]
  added: string[]
  threadLookup?: Omit<ThreadRef, "billIds">
  hearingLookup?: Omit<HearingRef, "billIds">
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

/** A thread (components/issues/threads.ts), as following it needs it. */
export type ThreadRef = {
  court: number
  issueId: string
  hearingId: number
  /** The thread's first bill heard: with the hearing, its address. */
  billId: string
  /** The title of the bill that carries it, for the list of what a reader
   * follows. */
  title: string
  /** Every bill number the thread has now. */
  billIds: string[]
}

export const threadTopicName = (
  thread: Pick<ThreadRef, "court" | "hearingId" | "billId">
) => `thread-${thread.court}-${thread.hearingId}-${thread.billId}`

const threadGroup = ({ billIds, ...lookup }: ThreadRef): Group => ({
  type: "thread",
  topicName: threadTopicName(lookup),
  court: lookup.court,
  lookup,
  billIds
})

export const followThread = async (
  uid: string | undefined,
  thread: ThreadRef
) => {
  if (uid) await addToGroup(uid, threadGroup(thread), thread.billIds)
}

export const unfollowThread = async (
  uid: string | undefined,
  thread: Pick<ThreadRef, "court" | "hearingId" | "billId">
) => {
  if (uid)
    await unfollowGroup(uid, {
      topicName: threadTopicName(thread),
      court: thread.court
    })
}

export const catchUpThread = async (
  uid: string | undefined,
  thread: ThreadRef
) => (uid ? catchUpGroup(uid, threadGroup(thread)) : [])

/** A sub-issue: a hearing and what it heard. */
export type HearingRef = {
  court: number
  issueId: string
  hearingId: number
  /** The committee's name for what it covered, and the day, for the list of
   * what a reader follows. */
  name: string
  startsAt: number
  /** Every bill number its proposals have now. */
  billIds: string[]
}

/** One hearing can sit under two issues; it is one thing to follow. */
export const hearingTopicName = (
  hearing: Pick<HearingRef, "court" | "hearingId">
) => `hearing-${hearing.court}-${hearing.hearingId}`

const hearingGroup = ({ billIds, ...lookup }: HearingRef): Group => ({
  type: "hearing",
  topicName: hearingTopicName(lookup),
  court: lookup.court,
  lookup,
  billIds
})

export const followHearing = async (
  uid: string | undefined,
  hearing: HearingRef
) => {
  if (uid) await addToGroup(uid, hearingGroup(hearing), hearing.billIds)
}

export const unfollowHearing = async (
  uid: string | undefined,
  hearing: Pick<HearingRef, "court" | "hearingId">
) => {
  if (uid)
    await unfollowGroup(uid, {
      topicName: hearingTopicName(hearing),
      court: hearing.court
    })
}

export const catchUpHearing = async (
  uid: string | undefined,
  hearing: HearingRef
) => (uid ? catchUpGroup(uid, hearingGroup(hearing)) : [])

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
