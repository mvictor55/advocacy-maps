import { chunk } from "lodash"
import { db, Timestamp } from "../firebase"
import { courtOfGroup, GROUP_TYPES, GroupRecord } from "../shared"

/** Firestore takes 500 writes to a batch. */
export const BATCH = 450

export type Subscription = GroupRecord & {
  /** On a sub-issue's record: the session its follower was last carried to. */
  carriedTo?: number
}

export type Write = (batch: FirebaseFirestore.WriteBatch) => void

/** Everyone's records of one kind for one session, by their topics' start. */
export const followersOf = async (prefix: string) => {
  const found = await db
    .collectionGroup("activeTopicSubscriptions")
    .where("topicName", ">=", prefix)
    .where("topicName", "<", `${prefix}\uf8ff`)
    .get()
  return found.docs.map(doc => ({
    ref: doc.ref,
    /** When they followed it. */
    since: doc.createTime.toMillis(),
    record: doc.data() as Subscription
  }))
}

export const subscriptionsOf = (uid: string) =>
  db.collection(`users/${uid}/activeTopicSubscriptions`)

export const asGroup = (data: FirebaseFirestore.DocumentData): GroupRecord => ({
  ...(data as GroupRecord),
  billIds: data.billIds ?? [],
  added: data.added ?? []
})

/** What someone follows now: every topic, and the records of a session that
 * stand for many bills. */
export const followedBy = async (uid: string, court: number) => {
  const mine = (await subscriptionsOf(uid).get()).docs
  return {
    follows: new Set(mine.map(doc => doc.id)),
    groups: mine
      .map(doc => asGroup(doc.data()))
      .filter(
        group =>
          (GROUP_TYPES as readonly string[]).includes(group.type) &&
          courtOfGroup(group) === court
      )
  }
}

/** Follows a bill for someone. */
export const followsBill =
  (uid: string, court: number, topicName: string, billId: string): Write =>
  batch =>
    batch.set(subscriptionsOf(uid).doc(topicName), {
      topicName,
      uid,
      billLookup: { billId, court },
      type: "bill"
    })

/** Puts a notice in someone's feed. */
export const tells =
  (uid: string, news: object): Write =>
  batch =>
    batch.create(db.collection(`users/${uid}/userNotificationFeed`).doc(), {
      uid,
      notification: { ...news, timestamp: Timestamp.now(), delivered: false },
      createdAt: Timestamp.now()
    })

export async function commit(writes: Write[]) {
  for (const group of chunk(writes, BATCH)) {
    const batch = db.batch()
    group.forEach(write => write(batch))
    await batch.commit()
  }
}
