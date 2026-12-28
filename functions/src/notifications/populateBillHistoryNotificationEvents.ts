// Sets up a document trigger for /events and queries the activeTopicSubscriptions collection group in Firestore
// for all subscriptions for the given topic event, then creates a notification document in the user's notification feed.
// This function runs every time a new topic event is created in the /events collection.
// Creates a notification document in the user's notification feed for each active subscription.

// Import necessary Firebase modules
import { onDocumentWritten } from "firebase-functions/v2/firestore"
import { getFirestore } from "firebase-admin/firestore"
import { issueUpdatesEnabled } from "../environment"
import { Timestamp } from "../firebase"
import { changeOf } from "./billNews"
import { BillHistoryUpdateNotification } from "./types"

// Get a reference to the Firestore database
const db = getFirestore()

// Define the populateBillNotificationEvents function
export const populateBillHistoryNotificationEvents = onDocumentWritten(
  "/generalCourts/{court}/bills/{billId}",
  async event => {
    const snapshot = event.data
    if (!snapshot || !snapshot.after.exists) {
      console.error("New snapshot does not exist")
      return
    }

    const documentCreated = !snapshot.before.exists

    const oldData = snapshot.before.data()
    const newData = snapshot.after.data()

    const { court } = event.params

    // What a committee did, where the added lines say (billNews.ts)
    let change: BillHistoryUpdateNotification["change"] = null

    // Create a notification event
    const createNotificationEvent = async (
      data: FirebaseFirestore.DocumentData
    ) => {
      const notificationEvent: BillHistoryUpdateNotification = {
        type: "bill",
        billCourt: court,
        billId: data?.id,
        billName: data?.content.Title,
        billHistory: data?.history,
        change,
        updateTime: Timestamp.now()
      }

      await db.collection("/notificationEvents").add(notificationEvent)
      return
    }

    const oldLength = oldData?.history.length ?? 0
    const newLength = newData?.history.length ?? 0

    if (newLength < 1) {
      console.log(
        "New bill history empty, skipping notification event creation."
      )
      return
    }

    const historyChanged = oldLength !== newLength
    console.log(`oldLength: ${oldLength}, newLength: ${newLength}`)

    if (!historyChanged) {
      console.log(
        "Bill History unchanged, skipping notification event creation/update"
      )
      return
    }

    // New bill added
    if (documentCreated && newData) {
      console.log("New Bill History notification event created")

      await createNotificationEvent(newData)

      return
    }

    if (issueUpdatesEnabled() && oldData && newData)
      change = await changeOf(
        court,
        event.params.billId,
        oldData,
        newData,
        new Date()
      ).catch(error => {
        // Unread, followers still get the line itself.
        console.error(`Could not read the change to ${newData.id}`, error)
        return null
      })

    const notificationEventSnapshot = await db
      .collection("/notificationEvents")
      .where("type", "==", "bill")
      .where("billCourt", "==", court)
      .where("billId", "==", newData?.id)
      .get()

    console.log(
      `${notificationEventSnapshot.docs} ${notificationEventSnapshot.docs.length}`
    )

    if (!notificationEventSnapshot.empty) {
      const notificationEventId = notificationEventSnapshot.docs[0].id

      if (historyChanged) {
        console.log("History changed, updating existing notification event")

        // Update the existing notification event
        await db
          .collection("/notificationEvents")
          .doc(notificationEventId)
          .update({
            billHistory: newData?.history,
            change,
            updateTime: Timestamp.now()
          })
      }
    } else {
      console.log(
        "No existing notification event found, creating new notification event"
      )

      if (newData) {
        await createNotificationEvent(newData)
      }
    }
  }
)
