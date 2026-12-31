// Sets up a document trigger for /events and queries the activeTopicSubscriptions collection group in Firestore
// for all subscriptions for the given topic event, then creates a notification document in the user's notification feed.
// This function runs every time a new topic event is created in the /notificationEvents collection.
// Creates a notification document in the user's notification feed for each active subscription.

// Import necessary Firebase modules
import { onDocumentWritten } from "firebase-functions/v2/firestore"
import { getFirestore } from "firebase-admin/firestore"
import { Timestamp } from "../firebase"
import { plainAction } from "./billChanges"
import {
  BallotQuestionUpdateNotification,
  BallotQuestionUpdateNotificationFields,
  BillChangeNews,
  BillHistoryUpdateNotification,
  BillHistoryUpdateNotificationFields,
  TestimonySubmissionNotification,
  TestimonySubmissionNotificationFields
} from "./types"
import { cloneDeep } from "lodash"
import { billCosignsEnabled } from "../environment"
import { isCurrentCourt, isInitiativePetition } from "../shared"

// Get a reference to the Firestore database
const db = getFirestore()

const changeFields = ({
  kind,
  newBillId,
  newBillTitle,
  aliveAs
}: BillChangeNews) => ({
  kind,
  newBillId,
  newBillTitle,
  ...(aliveAs && { aliveAs })
})

/**
 * What the followers of a topic are told of an event: one notice, or for a
 * bill, two where a committee's news is not the last of the lines added. The
 * last line alone would leave it out.
 *
 * A bill of this session that went into another is told of by the daily job
 * that moves its followers along (subIssues/), in one notice for all of a
 * proposal's bills, and so not here.
 */
export const noticesOf = (
  entity:
    | BillHistoryUpdateNotification
    | TestimonySubmissionNotification
    | BallotQuestionUpdateNotification
) => {
  const notice = createNotificationFields(entity)
  if (entity.type !== "bill" || !entity.change) return [notice]
  const latest = notice as BillHistoryUpdateNotificationFields
  if (
    entity.change.kind === "newNumber" &&
    isCurrentCourt(Number(entity.billCourt))
  )
    return latest.notification.billChange ? [] : [notice]
  if (latest.notification.billChange) return [notice]
  const { action, branch } = entity.change
  const news: BillHistoryUpdateNotificationFields = {
    ...latest,
    notification: {
      ...latest.notification,
      bodyText: action,
      subheader: branch,
      billChange: changeFields(entity.change),
      // Just before the line that came after it.
      timestamp: Timestamp.fromMillis(entity.updateTime.toMillis() - 1)
    }
  }
  return [news, notice]
}

const createNotificationFields = (
  entity:
    | BillHistoryUpdateNotification
    | TestimonySubmissionNotification
    | BallotQuestionUpdateNotification
):
  | BillHistoryUpdateNotificationFields
  | TestimonySubmissionNotificationFields
  | BallotQuestionUpdateNotificationFields => {
  switch (entity.type) {
    case "bill":
      if (entity.billHistory.length < 1) {
        console.log(`Invalid history length: ${entity.billHistory.length}`)
        throw new Error(`Invalid history length: ${entity.billHistory.length}`)
      }
      const lastHistoryAction =
        entity.billHistory[entity.billHistory.length - 1]
      return {
        uid: "",
        notification: {
          header: entity.billName,
          court: entity.billCourt,
          billId: entity.billId,
          bodyText: `${lastHistoryAction.Action}`,
          subheader: `${lastHistoryAction.Branch}`,
          isPetition: isInitiativePetition(
            entity.billHistory.map(h => h.Action)
          ),
          billChange:
            entity.change?.action === plainAction(lastHistoryAction.Action)
              ? changeFields(entity.change)
              : null,
          timestamp: entity.updateTime,
          type: "bill",
          isBillMatch: false,
          isUserMatch: false,
          delivered: false
        },
        createdAt: Timestamp.now()
      }

    case "testimony":
      return {
        uid: "",
        notification: {
          header: entity.billName,
          court: entity.billCourt,
          billId: entity.billId,
          bodyText: entity.testimonyContent,
          subheader: entity.testimonyUser,
          timestamp: entity.updateTime,
          position: entity.testimonyPosition,
          type: "testimony",
          isBillMatch: false,
          isUserMatch: false,
          isBallotQuestionMatch: false,
          isConferenceMatch: false,
          delivered: false,
          authorUid: entity.userId,
          testimonyId: entity.testimonyId,
          userRole: entity.userRole,
          ballotQuestionId: entity.ballotQuestionId ?? null,
          ballotQuestionCourt: entity.ballotQuestionCourt ?? null,
          conferenceId: entity.conferenceId ?? null,
          conferenceName: entity.conferenceName ?? null,
          cosignOf: entity.cosignOf ?? null
        },
        createdAt: Timestamp.now()
      }
    case "ballotQuestion":
      return {
        uid: "",
        notification: {
          type: "ballotQuestion",
          ballotQuestionId: entity.ballotQuestionId,
          ballotQuestionCourt: entity.ballotQuestionCourt,
          ballotStatus: entity.ballotStatus,
          header: entity.description,
          timestamp: entity.updateTime,
          isBallotQuestionMatch: true,
          delivered: false
        },
        createdAt: Timestamp.now()
      }

    default:
      console.log(`Invalid entity: ${entity}`)
      throw new Error(`Invalid entity: ${entity}`)
  }
}

type Topic =
  | BillHistoryUpdateNotification
  | TestimonySubmissionNotification
  | BallotQuestionUpdateNotification

/** Who follows something, and what kind of thing it is. */
type Follow = { uid: string; type: string }

/**
 * The author of the testimony on a bill that a new cosign cosigns. They are
 * always told of it, whether or not they follow the bill: it is their
 * testimony. Null for anything else, and where cosigning testimony on a bill is
 * off (environment.ts). A conference keeps its own rule, which is to tell only
 * its followers (docs/cosign-feature-spec.md, OOS-2).
 */
export const cosignedAuthor = (topic: Topic): string | null =>
  billCosignsEnabled() &&
  topic.type === "testimony" &&
  !topic.conferenceId &&
  !topic.ballotQuestionId &&
  topic.cosignOf?.authorUid !== topic.userId
    ? topic.cosignOf?.authorUid ?? null
    : null

/** What each reader is told of an event: one set of notices each, however
 * many of the things they follow it touches, marked with every reason. */
export const noticesByReader = (topic: Topic, follows: Follow[]) => {
  const notices = noticesOf(topic)
  const users: { [uid: string]: any[] } = {}
  const match = (uid: string, how: string) => {
    users[uid] ??= cloneDeep(notices).map(notice => ({ ...notice, uid }))
    for (const { notification } of users[uid]) notification[how] = true
  }

  for (const { uid, type } of follows) {
    // If the topic is a testimony and the user is not the author of the testimony
    if (topic.type === "testimony" && topic.userId !== uid) {
      if (type === "testimony") {
        match(uid, "isUserMatch")
      } else if (type === "ballotQuestion") {
        match(uid, "isBallotQuestionMatch")
      } else if (type === "conference") {
        match(uid, "isConferenceMatch")
      } else {
        match(uid, "isBillMatch")
      }
    }
    if (topic.type === "bill") match(uid, "isBillMatch")
    if (topic.type === "ballotQuestion") match(uid, "isBallotQuestionMatch")
  }

  const author = cosignedAuthor(topic)
  if (author) match(author, "isAuthorMatch")
  return users
}

// Define the publishNotifications function
export const publishNotifications = onDocumentWritten(
  "/notificationEvents/{topicEventId}",
  async event => {
    // Get the newly created topic event data
    const topic = event.data?.after.data() as
      | BillHistoryUpdateNotification
      | TestimonySubmissionNotification
      | BallotQuestionUpdateNotification
      | undefined

    if (!topic) {
      console.error("Invalid topic data:", topic)
      return
    }

    // Extract related Bill or Org data from the topic event
    const notificationPromises: any[] = []

    // Create a batch
    const batch = db.batch()
    console.log(`topic type: ${topic.type}`)

    const handleNotifications = async (
      topic:
        | BillHistoryUpdateNotification
        | TestimonySubmissionNotification
        | BallotQuestionUpdateNotification
    ) => {
      const topicNames =
        topic.type === "bill"
          ? [`bill-${topic.billCourt}-${topic.billId}`]
          : topic.type === "ballotQuestion"
          ? [
              `ballot-question-${topic.ballotQuestionCourt}-${topic.ballotQuestionId}`
            ]
          : [
              `testimony-${topic.userId}`,
              // Conference testimony goes to the conference's followers and
              // is kept off its bill, so the bill's followers don't hear of it.
              topic.conferenceId
                ? `conference-${topic.billCourt}-${topic.conferenceId}`
                : `bill-${topic.billCourt}-${topic.billId}`,
              ...(topic.ballotQuestionId && topic.ballotQuestionCourt != null
                ? [
                    `ballot-question-${topic.ballotQuestionCourt}-${topic.ballotQuestionId}`
                  ]
                : [])
            ]

      const topicNameSnapshot = await db
        .collectionGroup("activeTopicSubscriptions")
        .where("topicName", "in", topicNames)
        .get()

      const users = noticesByReader(
        topic,
        topicNameSnapshot.docs.map(doc => doc.data() as Follow)
      )

      // Iterate through users and set the notifications
      Object.values(users)
        .flat()
        .forEach(user => {
          const { uid } = user
          console.log(
            `Pushing notifications to users/${uid}/userNotificationFeed`
          )
          // Get a reference to the new notification document
          const docRef = db
            .collection(`users/${uid}/userNotificationFeed`)
            .doc()

          // Add the write operation to the batch
          batch.set(docRef, user)
        })
    }

    await handleNotifications(topic)

    notificationPromises.push(batch.commit())
  }
)
