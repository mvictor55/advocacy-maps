import { Timestamp } from "firebase/firestore"
import type { Position } from "components/db"
import type {
  BillHistoryUpdateNotificationFields,
  CarriedNotificationFields,
  CosignedEditNotificationFields,
  CosignOf,
  MovedOnNotificationFields,
  SubIssueNotificationFields,
  TakenOutNotificationFields
} from "functions/src/notifications/types"

export type { CosignOf }

/** What a notice about a followed sub-issue says beside its name. */
export type SubIssueNews = Pick<
  SubIssueNotificationFields["notification"],
  "change" | "issueId" | "subIssueId" | "bills" | "billCount"
>

/** What a notice says of followed bills that went into others, beside the name
 * of what they are followed through. */
export type MovedOnNews = Pick<
  MovedOnNotificationFields["notification"],
  "group" | "path" | "moves" | "moveCount"
>

/** What a notice says of bills taken out of a followed proposal, beside its
 * name. */
export type TakenOutNews = Pick<
  TakenOutNotificationFields["notification"],
  "path" | "takenOut"
>

/** What a notice says of a bill that carries proposals the reader follows,
 * beside its title. */
export type CarriedNews = Pick<
  CarriedNotificationFields["notification"],
  | "change"
  | "path"
  | "bodyText"
  | "billId"
  | "items"
  | "itemCount"
  | "morePath"
  | "who"
>

/** What a committee did with a bill the reader follows, beside the bill and
 * the Legislature's line. */
export type BillChangeNews = NonNullable<
  BillHistoryUpdateNotificationFields["notification"]["billChange"]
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
  isAuthorMatch?: boolean // the testimony cosigns the reader's own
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
  billChange?: BillChangeNews | null // set on news a committee made of a bill
} & Partial<Omit<SubIssueNews, "change">> & {
    // set on news of a followed sub-issue, or of a bill that carries proposals
    change?: SubIssueNews["change"] | CarriedNews["change"]
  } & Partial<Pick<CarriedNews, "items" | "itemCount" | "morePath" | "who">> &
  Partial<Pick<TakenOutNews, "takenOut">> & // set on news of bills taken out
  Partial<MovedOnNews> & // set on news of a followed bill that went into another
  Partial<Pick<CosignedEditNews, "signedVersion" | "carriesOver">> & {
    // set on news of testimony the reader cosigned
    signedPosition?: string
  }

export type Notifications = NotificationProps[]
