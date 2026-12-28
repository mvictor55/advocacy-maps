import { db } from "../firebase"
import { GroupRecord } from "../shared"

/** Firestore takes 500 writes to a batch. */
export const BATCH = 450

export type Subscription = GroupRecord & {
  /** On a hearing's or a sub-issue's record: the session its follower was
   * last carried to. */
  carriedTo?: number
}

/** Everyone's records of one kind for one session, by their topics' start. */
export const followersOf = async (prefix: string) => {
  const found = await db
    .collectionGroup("activeTopicSubscriptions")
    .where("topicName", ">=", prefix)
    .where("topicName", "<", `${prefix}\uf8ff`)
    .get()
  return found.docs.map(doc => ({
    ref: doc.ref,
    record: doc.data() as Subscription
  }))
}
