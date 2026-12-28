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
import { isInitiativePetition } from "../shared"

// Get a reference to the Firestore database
const db = getFirestore()

const changeFields = ({ kind, newBillId, newBillTitle }: BillChangeNews) => ({
  kind,
  newBillId,
  newBillTitle
})

/**
 * What the followers of a topic are told of an event: one notice, or for a
 * bill, two where a committee's news is not the last of the lines added. The
 * last line alone would leave it out.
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
      const notices = noticesOf(topic)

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

      const users: { [uid: string]: any[] } = {}

      // Iterate through the topicNameSnapshots and set the notifications
      topicNameSnapshot.forEach(subscription => {
        const { uid, type } = subscription.data()

        // Initialize user notification fields if they don't exist
        const initializeUserNotification = (uid: string) => {
          if (!users[uid]) {
            users[uid] = cloneDeep(notices).map(notice => ({ ...notice, uid }))
          }
        }
        const match = (how: string) => {
          initializeUserNotification(uid)
          for (const { notification } of users[uid]) notification[how] = true
        }

        // If the topic is a testimony and the user is not the author of the testimony
        if (topic.type === "testimony" && topic.userId !== uid) {
          if (type === "testimony") {
            match("isUserMatch")
          } else if (type === "ballotQuestion") {
            match("isBallotQuestionMatch")
          } else if (type === "conference") {
            match("isConferenceMatch")
          } else {
            match("isBillMatch")
          }
        }

        // If the topic is a bill
        if (topic.type === "bill") match("isBillMatch")

        if (topic.type === "ballotQuestion") match("isBallotQuestionMatch")
      })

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
