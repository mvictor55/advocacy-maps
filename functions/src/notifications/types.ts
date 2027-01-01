import { Frequency } from "../auth/types"
import { BillHistory } from "../bills/types"
import { Timestamp } from "../firebase"
import type { BillChangeKind } from "./billChanges"

export interface Notification {
  type: string
  updateTime: Timestamp
  billCourt: string
  billId: string
  billName: string
}

/** What a committee did with a bill, by a line just added to its history
 * (billChanges.ts, billNews.ts). */
export type BillChangeNews = {
  kind: BillChangeKind
  /** The Legislature's line, as plain text, and who acted: "House",
   * "Senate" or "Joint". */
  action: string
  branch: string
  /** The number that carries the bill on, where it has a new one, and its
   * title where MAPLE had it. */
  newBillId: string | null
  newBillTitle: string | null
  /** For one that was set aside, the number its proposal is still alive
   * under; missing or null where it is not. */
  aliveAs?: string | null
}

export type BillHistoryUpdateNotification = Notification & {
  type: "bill"
  billHistory: BillHistory
  /** What a committee did, among the lines just added; null where they say
   * nothing of the kind. Read only where the switch for what followers are
   * sent is on (environment.ts). */
  change?: BillChangeNews | null
}

/** The testimony a cosign cosigns, as it read when the cosign was published,
 * so the newsfeed can quote it: its author's name and its first words. */
export type CosignOf = {
  authorName: string
  content: string
  /** Who wrote it, to tell them of the cosign (publishNotifications.ts).
   * Missing on events from before they were told. */
  authorUid?: string
}

export type TestimonySubmissionNotification = Notification & {
  type: "testimony"
  userId: string
  userRole: string
  testimonyId: string
  testimonyUser: string
  testimonyPosition: string
  testimonyContent: string
  testimonyVersion: number
  ballotQuestionId?: string | null
  ballotQuestionCourt?: number | null
  conferenceId?: string | null
  /** The conference's name for headings, set with conferenceId. */
  conferenceName?: string | null
  /** Set on a cosign whose cosigned testimony still exists. */
  cosignOf?: CosignOf | null
}

export interface TestimonySubmissionNotificationFields {
  uid: string
  notification: {
    bodyText: string
    header: string
    court: string
    billId: string
    subheader: string
    timestamp: FirebaseFirestore.Timestamp
    type: string
    position: string
    isBillMatch: boolean
    isUserMatch: boolean
    isBallotQuestionMatch: boolean
    /** The reader follows the conference the testimony was filed on. */
    isConferenceMatch?: boolean
    /** The testimony is a cosign of the reader's own. They are told whether
     * or not they follow the bill or the person. */
    isAuthorMatch?: boolean
    delivered: boolean
    testimonyId: string
    userRole: string
    authorUid: string
    ballotQuestionId?: string | null
    ballotQuestionCourt?: number | null
    conferenceId?: string | null
    conferenceName?: string | null
    cosignOf?: CosignOf | null
  }
  createdAt: FirebaseFirestore.Timestamp
}

export interface BillHistoryUpdateNotificationFields {
  uid: string
  notification: {
    bodyText: string
    header: string
    court: string
    billId: string
    subheader: string
    /** Whether the bill is an initiative petition, whose record reads
     * differently (shared/initiativePetition.ts). */
    isPetition?: boolean
    /** Set where the line says what a committee did with the bill. */
    billChange?: Omit<BillChangeNews, "action" | "branch"> | null
    timestamp: FirebaseFirestore.Timestamp
    type: string
    isBillMatch: boolean
    isUserMatch: boolean
    delivered: boolean
  }
  createdAt: FirebaseFirestore.Timestamp
}

export type BallotQuestionUpdateNotification = {
  type: "ballotQuestion"
  updateTime: Timestamp
  ballotQuestionId: string
  ballotQuestionCourt: number
  ballotStatus: string
  description: string | null
}

export interface BallotQuestionUpdateNotificationFields {
  uid: string
  notification: {
    type: "ballotQuestion"
    ballotQuestionId: string
    ballotQuestionCourt: number
    ballotStatus: string
    header: string | null
    timestamp: FirebaseFirestore.Timestamp
    isBallotQuestionMatch: boolean
    delivered: boolean
  }
  createdAt: FirebaseFirestore.Timestamp
}

/** News of a sub-issue the reader follows (functions/src/subIssues): it goes
 * on in a new session, it has new bills, or MAPLE has closed it. */
export interface SubIssueNotificationFields {
  uid: string
  notification: {
    type: "subIssue"
    change: "carried" | "added" | "closed"
    /** The sub-issue's name. */
    header: string
    bodyText: string
    court: string
    issueId: string
    subIssueId: number
    /** The first few bills added, and how many there were; on one that is
     * closed, how many it had. */
    bills: { id: string; title: string }[]
    billCount: number
    timestamp: FirebaseFirestore.Timestamp
    delivered: boolean
  }
  createdAt: FirebaseFirestore.Timestamp
}

/** One or more bills that went into another, as the Legislature's record has
 * it (shared/proposals/moves.ts). */
export type MovedOn = {
  /** The bills that moved, by number. */
  from: string[]
  /** The bill they went into, and its title. */
  to: string
  title: string
  /** `replaced` by a bill that stands in for it, `attached` to one on the same
   * subject, or its `text` printed under another number. */
  how: "replaced" | "attached" | "text"
  /** Whether what replaced them is a committee's new draft. */
  drafted: boolean
  /** The Legislature's own line, as plain text. */
  action: string
}

/** News that a bill went into another, for those who follow it: by itself, or
 * through its proposal or a sub-issue (subIssues/updateProposalFollowers.ts).
 * They follow the other from now on. */
export interface MovedOnNotificationFields {
  uid: string
  notification: {
    type: "movedOn"
    /** What they follow that it is of: a proposal (a thread), a sub-issue, or
     * the bill by itself. */
    group: "thread" | "subIssue" | "bill"
    /** Its name. */
    header: string
    bodyText: string
    court: string
    /** Where they can read it and unfollow it. */
    path: string
    /** The first few moves, and how many there were. */
    moves: MovedOn[]
    moveCount: number
    timestamp: FirebaseFirestore.Timestamp
    delivered: boolean
  }
  createdAt: FirebaseFirestore.Timestamp
}

/** Bills that were taken out of a proposal, and the proposal they are in now. */
export type TakenOut = {
  bills: string[]
  /** That proposal's name, and its page, at the button that unfollows it. */
  title: string
  path: string
  /** Who told them apart, whether a person has checked it, and why. */
  by: "ai" | "person"
  checked: boolean
  why: string
}

/** News that bills were taken out of a proposal somebody follows
 * (subIssues/updateProposalFollowers.ts). They go on following both. */
export interface TakenOutNotificationFields {
  uid: string
  notification: {
    type: "takenOut"
    /** The name of the proposal they were taken out of, and its page. */
    header: string
    path: string
    bodyText: string
    court: string
    takenOut: TakenOut[]
    timestamp: FirebaseFirestore.Timestamp
    delivered: boolean
  }
  createdAt: FirebaseFirestore.Timestamp
}

/** News of a proposal the reader follows that a person has confirmed is in a
 * bigger bill (subIssues/tellBiggerBillFollowers.ts): that it is, and later
 * how that bill ended. */
export interface BiggerBillNotificationFields {
  uid: string
  notification: {
    type: "biggerBill"
    /** What there is to tell. All but the first are how the bill ended:
     * `inPart` where the Governor vetoed parts of it, `died` where its session
     * ended first. */
    change: "confirmed" | "law" | "inPart" | "died"
    /** What became of the proposal in the final text; null for "confirmed"
     * and "died". */
    result: "same" | "changed" | "leftOut" | null
    /** The proposal's name. */
    header: string
    bodyText: string
    court: string
    /** Its page on the site. */
    path: string
    /** What readers call the bigger bill, after "the". */
    biggerBill: string
    /** Its versions with a match, or the number that became law. */
    bills: { id: string; title: string }[]
    billCount: number
    timestamp: FirebaseFirestore.Timestamp
    delivered: boolean
  }
  createdAt: FirebaseFirestore.Timestamp
}

/** News for a person who cosigned testimony on a bill
 * (tellCosignersOfEdits.ts): its author has published an edit. */
export interface CosignedEditNotificationFields {
  uid: string
  notification: {
    type: "cosignedEdit"
    /** The bill's title. */
    header: string
    billId: string
    court: string
    /** The author's name. */
    subheader: string
    authorUid: string
    userRole: string
    testimonyId: string
    /** The version published, and the position it takes. */
    version: number
    position: string
    /** The version the reader signed, and the position it took. */
    signedVersion: number | null
    signedPosition: string
    /** Whether the reader's cosign counts toward the new version. It does
     * unless the author has changed sides. */
    carriesOver: boolean
    timestamp: FirebaseFirestore.Timestamp
    delivered: boolean
  }
  createdAt: FirebaseFirestore.Timestamp
}

export interface Profile {
  email?: string
  notificationFrequency?: Frequency
  nextDigestAt?: FirebaseFirestore.Timestamp
  contactInfo?: {
    publicEmail?: string
  }
}
