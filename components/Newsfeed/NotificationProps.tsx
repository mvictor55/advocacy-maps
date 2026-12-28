import { Timestamp } from "firebase/firestore"
import type {
  CosignOf,
  NewNumbersNotificationFields,
  SubIssueNotificationFields
} from "functions/src/notifications/types"

export type { CosignOf }

/** What a notice about a followed sub-issue says beside its name. */
export type SubIssueNews = Pick<
  SubIssueNotificationFields["notification"],
  "change" | "issueId" | "subIssueId" | "bills" | "billCount"
>

/** What a notice says of a followed proposal or hearing that moved to new
 * bill numbers, beside its name. */
export type NewNumbersNews = Pick<
  NewNumbersNotificationFields["notification"],
  "group" | "path" | "bills" | "billCount"
>

export type NotificationProps = {
  authorUid: string // Testimony author
  billId: string
  bodyText: string
  court: string
  createdAt: Timestamp
  delivered: boolean
  header: string // Bill Title or BQ description
  id: number
  isBillMatch: boolean // Is subscribed to Bill
  isUserMatch: boolean // is subscribed to User/Org
  isBallotQuestionMatch?: boolean
  position: string
  subheader: string
  testimonyId: string
  timestamp: Timestamp
  topicName: string
  type: string
  userRole: string
  // Ballot question fields
  ballotQuestionId?: string
  ballotQuestionCourt?: number
  ballotStatus?: string
  // Set on testimony to a committee of conference
  conferenceId?: string | null
  conferenceName?: string | null
  isConferenceMatch?: boolean // is subscribed to the conference
  cosignOf?: CosignOf | null // set when the testimony cosigns another
} & Partial<SubIssueNews> & // set on news of a followed sub-issue
  Partial<NewNumbersNews> // set on news of a followed proposal or hearing

export type Notifications = NotificationProps[]
