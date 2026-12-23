import { collection, deleteDoc, doc, getDoc, setDoc } from "firebase/firestore"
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

export const followBill = async (
  uid: string | undefined,
  bill: Pick<Bill, "id" | "court">
) => {
  const topicName = billTopicName(bill.court, bill.id)
  await setDoc(getTopicRef(uid, topicName), {
    topicName,
    uid,
    billLookup: {
      billId: bill.id,
      court: bill.court
    },
    type: "bill"
  })
}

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
 * Following a thread (components/issues/threads.ts): one proposal across
 * the bill numbers it has had.
 *
 * MAPLE sends updates by bill number, so following a thread follows each of
 * its numbers as a bill, and keeps a record of its own saying which thread
 * that was and which numbers it added. A number the reader already followed
 * is left as theirs: unfollowing the thread takes away only the numbers the
 * thread added. When the thread has moved to a new number, catchUpThread
 * adds it; the thread's page calls that for a follower who opens it.
 * Nothing adds the number while the follower is away: that takes a job on
 * the server, which does not exist yet.
 */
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

/** The bill numbers that are not followed yet, of those given. */
const notFollowed = async (uid: string, court: number, ids: string[]) =>
  (
    await Promise.all(
      ids.map(async id =>
        (await followsTopic(uid, billTopicName(court, id))) ? [] : [id]
      )
    )
  ).flat()

const threadRecord = (uid: string, thread: ThreadRef, added: string[]) => ({
  topicName: threadTopicName(thread),
  uid,
  threadLookup: {
    court: thread.court,
    issueId: thread.issueId,
    hearingId: thread.hearingId,
    billId: thread.billId,
    title: thread.title
  },
  billIds: thread.billIds,
  added,
  type: "thread"
})

export const followThread = async (
  uid: string | undefined,
  thread: ThreadRef
) => {
  if (!uid) return
  const added = await notFollowed(uid, thread.court, thread.billIds)
  await Promise.all(
    added.map(id => followBill(uid, { court: thread.court, id }))
  )
  await setDoc(
    getTopicRef(uid, threadTopicName(thread)),
    threadRecord(uid, thread, added)
  )
}

export const unfollowThread = async (
  uid: string | undefined,
  thread: Pick<ThreadRef, "court" | "hearingId" | "billId">
) => {
  if (!uid) return
  const ref = getTopicRef(uid, threadTopicName(thread))
  const added = ((await getDoc(ref)).data()?.added ?? []) as string[]
  await Promise.all(
    added.map(id => unfollowTopic(uid, billTopicName(thread.court, id)))
  )
  await deleteDoc(ref)
}

/**
 * Brings a followed thread up to date: follows the bill numbers the thread
 * has gained since it was followed, and returns them. Returns none where
 * the thread isn't followed or has not moved.
 */
export const catchUpThread = async (
  uid: string | undefined,
  thread: ThreadRef
): Promise<string[]> => {
  if (!uid) return []
  const ref = getTopicRef(uid, threadTopicName(thread))
  const record = (await getDoc(ref)).data()
  if (!record) return []
  const known = (record.billIds ?? []) as string[]
  const gained = thread.billIds.filter(id => !known.includes(id))
  if (gained.length === 0) return []
  const added = await notFollowed(uid, thread.court, gained)
  await Promise.all(
    added.map(id => followBill(uid, { court: thread.court, id }))
  )
  await setDoc(
    ref,
    threadRecord(uid, thread, [...((record.added ?? []) as string[]), ...added])
  )
  return gained
}
