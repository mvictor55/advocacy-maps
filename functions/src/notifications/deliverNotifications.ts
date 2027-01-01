import { onSchedule } from "firebase-functions/v2/scheduler"
import * as handlebars from "handlebars"
import * as fs from "fs"
import { auth, db, Timestamp } from "../firebase"
import {
  convertHtmlToText,
  getNextDigestAt,
  getNotificationStartDate
} from "./helpers"
import { startOfDay } from "date-fns"
import {
  BillHistoryUpdateNotificationFields,
  CosignedEditNotificationFields,
  BiggerBillNotificationFields,
  MovedOnNotificationFields,
  Profile,
  SubIssueNotificationFields,
  TakenOutNotificationFields,
  TestimonySubmissionNotificationFields
} from "./types"
import {
  BallotQuestionDigest,
  BillDigest,
  BillResult,
  ConferenceDigest,
  NotificationEmailDigest,
  Position,
  UserDigest
} from "./emailTypes"
import {
  digestBiggerBills,
  digestMoves,
  digestMovedOn,
  digestSubIssues,
  digestTakenOut
} from "./moves"
import { digestCosignedEdits } from "./cosignedEditDigest"
import { digestCosignsOfYours } from "./cosignsOfYoursDigest"
import { prepareHandlebars } from "../email/handlebarsHelpers"
import { Frequency } from "../auth/types"
import { ConferencePosition } from "../testimony/types"
import { GROUP_TYPES, groupName, GroupRecord, groupThrough } from "../shared"
import { CONFERENCE_STANCES } from "../shared/conferences"
import {
  billCosignsEnabled,
  isProduction,
  issueUpdatesEnabled,
  biggerBillsEnabled
} from "../environment"

const PROFILE_BATCH_SIZE = 50
const NUM_BILLS_TO_DISPLAY = 4
const NUM_USERS_TO_DISPLAY = 4
const NUM_TESTIMONIES_TO_DISPLAY = 6
const NUM_BALLOT_QUESTIONS_TO_DISPLAY = 4
const NUM_CONFERENCES_TO_DISPLAY = 4
const EMAIL_TEMPLATE_PATH = "../email/digestEmail.handlebars"

const path = require("path")

const getVerifiedUserEmail = async (uid: string) => {
  try {
    const userRecord = await auth.getUser(uid)
    if (userRecord && userRecord.email && userRecord.emailVerified) {
      return userRecord.email
    } else {
      return null
    }
  } catch (error) {
    console.error(`Error getting user email for UID ${uid}:`, error)
    return null
  }
}

// TODO: Batching (at both user + email level)?
const deliverEmailNotifications = async () => {
  const now = Timestamp.fromDate(startOfDay(new Date()))

  prepareHandlebars()

  let numProfilesProcessed = 0

  let profilesSnapshot = await db
    .collection("profiles")
    .where("nextDigestAt", "<=", now)
    .limit(PROFILE_BATCH_SIZE)
    .get()

  if (profilesSnapshot.empty) {
    console.log(
      `No profiles found with nextDigestAt <= ${now.toDate()} - sending 0 emails`
    )
    return
  }

  do {
    console.log(
      `Processing batch of ${
        profilesSnapshot.size
      } profiles with nextDigestAt <= ${now.toDate()} starting with ${
        profilesSnapshot.docs[0].id
      }`
    )
    numProfilesProcessed += profilesSnapshot.size

    const emailPromises = profilesSnapshot.docs.map(async profileDoc => {
      const profile = profileDoc.data() as Profile
      if (
        !profile ||
        !profile.notificationFrequency ||
        profile.notificationFrequency === "None"
      ) {
        console.log(
          `User ${profileDoc.id} has no notificationFrequency - skipping`
        )
        return
      }

      const defaultEmail = profile.email || profile.contactInfo?.publicEmail
      const verifiedEmail =
        (await getVerifiedUserEmail(profileDoc.id)) || defaultEmail
      if (!verifiedEmail) {
        console.log(
          `Skipping user ${profileDoc.id} because they have no verified email address`
        )
        return
      }

      const digestData = await buildDigestData(
        profileDoc.id,
        now,
        profile.notificationFrequency
      )

      const batch = db.batch()

      if (
        digestData.numBillsWithNewTestimony === 0 &&
        digestData.numUsersWithNewTestimony === 0 &&
        digestData.numBallotQuestionsWithNewTestimony === 0 &&
        digestData.numConferencesWithNewTestimony === 0 &&
        digestData.numBillsMoved === 0 &&
        digestData.subIssues.length === 0 &&
        digestData.movedOn.length === 0 &&
        digestData.takenOut.length === 0 &&
        digestData.biggerBills.length === 0 &&
        digestData.cosignedEdits.length === 0 &&
        digestData.cosignsOfYours.length === 0
      ) {
        console.log(
          `No new notifications for ${profileDoc.id} - not sending email`
        )
      } else {
        console.log(
          `Sending email to user ${profileDoc.id} with data: ${digestData}`
        )
        const htmlString = renderToHtmlString(digestData)

        const email = {
          to: [verifiedEmail],
          message: {
            subject: `${
              isProduction() ? "" : "DEV: "
            }Your Notifications Digest`,
            text: convertHtmlToText(htmlString), // TODO: Just make a text template for this
            html: htmlString
          },
          createdAt: Timestamp.now()
        }
        batch.create(db.collection("emails").doc(), email)

        console.log(`Saving email message to user ${profileDoc.id}`)
      }

      const nextDigestAt = getNextDigestAt(profile.notificationFrequency)
      batch.update(profileDoc.ref, { nextDigestAt })
      await batch.commit()

      console.log(
        `Updated nextDigestAt for ${profileDoc.id} to ${nextDigestAt?.toDate()}`
      )
    })

    await Promise.all(emailPromises)

    profilesSnapshot = await db
      .collection("profiles")
      .where("nextDigestAt", "<=", now)
      .startAfter(profilesSnapshot.docs[profilesSnapshot.docs.length - 1])
      .limit(PROFILE_BATCH_SIZE)
      .get()
  } while (!profilesSnapshot.empty)

  console.log(`Finished processing ${numProfilesProcessed} profiles`)
}

/** The proposals and sub-issues a reader follows. */
const getFollowedGroups = async (userId: string) => {
  const found = await db
    .collection(`users/${userId}/activeTopicSubscriptions`)
    .where("type", "in", [...GROUP_TYPES])
    .get()
  return found.docs.map(doc => doc.data() as GroupRecord)
}

export const buildDigestData = async (
  userId: string,
  now: Timestamp,
  notificationFrequency: Frequency
) => {
  const startDate = getNotificationStartDate(notificationFrequency, now)

  // Bills that moved, and news of sub-issues and proposals, are
  // read only where their switch is on (environment.ts), and so are edits of
  // the testimony the reader cosigned, under its own. Both off, this is the
  // query the digest always made, and the email reports new testimony alone.
  const withIssueUpdates = issueUpdatesEnabled()
  const withBiggerBills = biggerBillsEnabled()
  const withCosignedEdits = billCosignsEnabled()
  const more = [
    ...(withIssueUpdates ? ["bill", "subIssue", "movedOn", "takenOut"] : []),
    ...(withBiggerBills ? ["biggerBill"] : []),
    ...(withCosignedEdits ? ["cosignedEdit"] : [])
  ]
  const feed = db.collection(`users/${userId}/userNotificationFeed`)
  const notificationsSnapshot = await (more.length > 0
    ? feed.where("notification.type", "in", ["testimony", ...more])
    : feed.where("notification.type", "==", "testimony")
  )
    .where("notification.timestamp", ">=", startDate)
    .where("notification.timestamp", "<", now)
    .get()

  const billsById: { [billId: string]: BillDigest } = {}
  const usersById: { [userId: string]: UserDigest } = {}
  const ballotQuestionsById: { [bqId: string]: BallotQuestionDigest } = {}
  const conferencesById: { [conferenceId: string]: ConferenceDigest } = {}

  const notifications = notificationsSnapshot.docs.map(
    doc =>
      doc.data().notification as
        | TestimonySubmissionNotificationFields["notification"]
        | BillHistoryUpdateNotificationFields["notification"]
        | SubIssueNotificationFields["notification"]
        | MovedOnNotificationFields["notification"]
        | TakenOutNotificationFields["notification"]
        | BiggerBillNotificationFields["notification"]
        | CosignedEditNotificationFields["notification"]
  )
  const moved = notifications.filter(
    (n): n is BillHistoryUpdateNotificationFields["notification"] =>
      withIssueUpdates && n.type === "bill"
  )
  const news = notifications.filter(
    (n): n is SubIssueNotificationFields["notification"] =>
      withIssueUpdates && n.type === "subIssue"
  )
  const onward = notifications.filter(
    (n): n is MovedOnNotificationFields["notification"] =>
      withIssueUpdates && n.type === "movedOn"
  )
  const parted = notifications.filter(
    (n): n is TakenOutNotificationFields["notification"] =>
      withIssueUpdates && n.type === "takenOut"
  )
  const inBigger = notifications.filter(
    (n): n is BiggerBillNotificationFields["notification"] =>
      withBiggerBills && n.type === "biggerBill"
  )
  const edits = notifications.filter(
    (n): n is CosignedEditNotificationFields["notification"] =>
      withCosignedEdits && n.type === "cosignedEdit"
  )
  const allTestimony = notifications.filter(
    (n): n is TestimonySubmissionNotificationFields["notification"] =>
      n.type === "testimony"
  )
  // A cosign of the reader's own testimony is told once, as that, and not
  // again under the bill or the person they follow.
  const ofYours = allTestimony.filter(n => withCosignedEdits && n.isAuthorMatch)
  const testimony = allTestimony.filter(n => !ofYours.includes(n))

  testimony.forEach(notification => {
    // Read only for conference testimony; a bill position has no stance.
    const stance =
      CONFERENCE_STANCES[notification.position as ConferencePosition]

    // On a bill a cosign is told apart from testimony; a conference counts
    // the two together.
    const cosigned = !!notification.cosignOf && !notification.conferenceId

    if (notification.isBillMatch && cosigned) {
      const bill = (billsById[notification.billId] ??= {
        billId: notification.billId,
        billName: notification.header,
        billCourt: notification.court,
        endorseCount: 0,
        neutralCount: 0,
        opposeCount: 0
      })
      const cosigns = (bill.cosigns ??= {
        total: 0,
        endorse: 0,
        neutral: 0,
        oppose: 0
      })
      cosigns.total++
      cosigns[notification.position as Position]++
    } else if (notification.isBillMatch) {
      if (billsById[notification.billId]) {
        const bill = billsById[notification.billId]

        switch (notification.position) {
          case "endorse":
            bill.endorseCount++
            break
          case "neutral":
            bill.neutralCount++
            break
          case "oppose":
            bill.opposeCount++
            break
          default:
            console.error(`Unknown position: ${notification.position}`)
            break
        }
      } else {
        billsById[notification.billId] = {
          billId: notification.billId,
          billName: notification.header,
          billCourt: notification.court,
          endorseCount: notification.position === "endorse" ? 1 : 0,
          neutralCount: notification.position === "neutral" ? 1 : 0,
          opposeCount: notification.position === "oppose" ? 1 : 0
        }
      }
    }

    if (notification.isUserMatch) {
      const billResult: BillResult = {
        billId: notification.billId,
        court: notification.court,
        ...(notification.conferenceId
          ? {
              conferenceId: notification.conferenceId,
              stance
            }
          : { position: notification.position as Position })
      }
      const user = (usersById[notification.authorUid] ??= {
        userId: notification.authorUid,
        userName: notification.subheader,
        bills: [],
        newTestimonyCount: 0
      })
      user.bills.push(billResult)
      if (cosigned) user.newCosignCount = (user.newCosignCount ?? 0) + 1
      else user.newTestimonyCount++
    }

    if (notification.isBallotQuestionMatch && notification.ballotQuestionId) {
      const bqId = notification.ballotQuestionId
      if (ballotQuestionsById[bqId]) {
        const bq = ballotQuestionsById[bqId]
        switch (notification.position) {
          case "endorse":
            bq.endorseCount++
            break
          case "neutral":
            bq.neutralCount++
            break
          case "oppose":
            bq.opposeCount++
            break
          default:
            console.error(`Unknown position: ${notification.position}`)
            break
        }
      } else {
        ballotQuestionsById[bqId] = {
          ballotQuestionId: bqId,
          description: notification.header,
          endorseCount: notification.position === "endorse" ? 1 : 0,
          neutralCount: notification.position === "neutral" ? 1 : 0,
          opposeCount: notification.position === "oppose" ? 1 : 0
        }
      }
    }

    if (notification.isConferenceMatch && notification.conferenceId) {
      const id = notification.conferenceId
      const conference = (conferencesById[id] ??= {
        conferenceId: id,
        conferenceName: notification.conferenceName || notification.header,
        court: notification.court,
        newTestimonyCount: 0,
        stances: Object.values(CONFERENCE_STANCES).map(stance => ({
          stance,
          count: 0
        }))
      })
      const row = conference.stances.find(s => s.stance === stance)
      if (row) row.count++
      else
        console.error(`Unknown conference position: ${notification.position}`)
      conference.newTestimonyCount++
    }
  })

  // The most talked about first, testimony and cosigns added.
  const inputOn = (bill: BillDigest) =>
    bill.endorseCount +
    bill.neutralCount +
    bill.opposeCount +
    (bill.cosigns?.total ?? 0)
  const bills = Object.values(billsById).sort((a, b) => inputOn(b) - inputOn(a))

  const users = Object.values(usersById)
    .map(userDigest => {
      return {
        ...userDigest,
        bills: userDigest.bills.slice(0, NUM_TESTIMONIES_TO_DISPLAY)
      }
    })
    .sort(
      (a, b) =>
        b.newTestimonyCount +
        (b.newCosignCount ?? 0) -
        (a.newTestimonyCount + (a.newCosignCount ?? 0))
    )

  const ballotQuestions = Object.values(ballotQuestionsById).sort((a, b) => {
    return (
      b.endorseCount +
      b.neutralCount +
      b.opposeCount -
      (a.endorseCount + a.neutralCount + a.opposeCount)
    )
  })

  const conferences = Object.values(conferencesById).sort(
    (a, b) => b.newTestimonyCount - a.newTestimonyCount
  )

  const shown = bills.slice(0, NUM_BILLS_TO_DISPLAY)
  const groups =
    moved.length > 0 || (withIssueUpdates && shown.length > 0)
      ? await getFollowedGroups(userId)
      : []
  for (const bill of shown) {
    const group = groupThrough(groups, Number(bill.billCourt), bill.billId)
    if (group?.type === "thread") bill.proposal = groupName(group)
  }

  return {
    ...digestMoves(moved, groups),
    subIssues: digestSubIssues(news),
    movedOn: digestMovedOn(onward),
    takenOut: digestTakenOut(parted),
    biggerBills: digestBiggerBills(inBigger),
    ...digestCosignedEdits(edits),
    cosignsOfYours: digestCosignsOfYours(ofYours),
    notificationFrequency,
    startDate: startDate.toDate(),
    endDate: now.toDate(),
    bills: shown,
    numBillsWithNewTestimony: bills.length,
    users: users.slice(0, NUM_USERS_TO_DISPLAY),
    numUsersWithNewTestimony: users.length,
    ballotQuestions: ballotQuestions.slice(0, NUM_BALLOT_QUESTIONS_TO_DISPLAY),
    numBallotQuestionsWithNewTestimony: ballotQuestions.length,
    conferences: conferences.slice(0, NUM_CONFERENCES_TO_DISPLAY),
    numConferencesWithNewTestimony: conferences.length
  }
}

// TODO: Unit tests
const renderToHtmlString = (digestData: NotificationEmailDigest) => {
  // TODO: Can we move the compilation up so we only compile the template once?
  const templateSource = fs.readFileSync(
    path.join(__dirname, EMAIL_TEMPLATE_PATH),
    "utf8"
  )
  const compiledTemplate = handlebars.compile(templateSource)
  return compiledTemplate(digestData)
}

// Firebase Functions
export const deliverNotifications = onSchedule(
  {
    schedule: "47 9 * * *", // 9:47 AM every day
    timeZone: "America/New_York",
    memory: "1GiB"
  },
  deliverEmailNotifications
)
