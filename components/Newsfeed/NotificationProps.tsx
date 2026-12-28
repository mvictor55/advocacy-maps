import { Timestamp } from "firebase/firestore"
import type { Position } from "components/db"
import type {
  BillChangeNotificationFields,
  CosignedEditNotificationFields,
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

/** What a notice says of a bill the reader testified on that a committee
 * changed, beside the bill and the Legislature's line. */
export type BillChangeNews = Pick<
  BillChangeNotificationFields["notification"],
  "billChange" | "newBillId" | "newBillTitle"
>

/** What a notice says of testimony the reader cosigned that its author has
 * edited, beside the author and the bill. */
export type CosignedEditNews = Pick<
  CosignedEditNotificationFields["notification"],
  "signedVersion" | "carriesOver"
> & { position: Position; signedPosition: Position }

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
  Partial<NewNumbersNews> & // set on news of a followed proposal or hearing
  Partial<BillChangeNews> & // set on news of a bill the reader testified on
  Partial<Pick<CosignedEditNews, "signedVersion" | "carriesOver">> & {
    // set on news of testimony the reader cosigned
    signedPosition?: string
  }

export type Notifications = NotificationProps[]
