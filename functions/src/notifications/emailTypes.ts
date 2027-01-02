import { Frequency } from "../auth/types"

/** New cosigns of testimony on a bill, told apart from new testimony. */
export type CosignsDigest = {
  total: number
  endorse: number
  neutral: number
  oppose: number
}
export type BillDigest = {
  billId: string
  billName: string
  billCourt: string
  /** New testimony, by position. */
  endorseCount: number
  neutralCount: number
  opposeCount: number
  /** Set only where someone cosigned. */
  cosigns?: CosignsDigest
  /** The name of the followed proposal it is part of, where the reader follows
   * it through one. */
  proposal?: string
}
export type Position = "endorse" | "neutral" | "oppose"
export type BillResult = {
  billId: string
  court: string
} & (
  | { position: Position }
  // Testimony on a committee of conference links the conference and says its
  // stance in words, since the position images are bill stances.
  | { conferenceId: string; stance: string }
)
export type UserDigest = {
  userId: string
  userName: string
  bills: BillResult[]
  newTestimonyCount: number // displayed bills are capped at 6
  /** Testimony by others on bills that they cosigned, which the bills above
   * include. Set only where they did. */
  newCosignCount?: number
}
export type BallotQuestionDigest = {
  ballotQuestionId: string
  description: string
  endorseCount: number
  neutralCount: number
  opposeCount: number
}
/** Testimony on a followed committee of conference, counted by stance. */
export type ConferenceDigest = {
  conferenceId: string
  conferenceName: string
  court: string
  newTestimonyCount: number
  /** Every stance, in the site's order, so digests compare at a glance. */
  stances: { stance: string; count: number }[]
}
/** One step in the Legislature's record, in its words, and the bills that
 * took it. */
export type MovedStep = {
  branch: string
  action: string
  /** The step in the words the site uses for where a bill stands
   * (shared/billStatus.ts); null where the line is not such a step. */
  words: string | null
  /** The number that carries its bills on, for a step that gave them a new
   * one, and its title where MAPLE had it. */
  newBill: { billId: string; billCourt: string; billName: string | null } | null
  bills: {
    billId: string
    billCourt: string
    billName: string
    /** For one set aside whose proposal was not: "Still alive as S.1999". */
    alive?: string
  }[]
  moreBills: number
}
/** The bills that moved under one thing the reader follows. */
export type MovesDigest = {
  /** Null for the bills followed on their own. */
  name: string | null
  url: string | null
  /** "Part of a proposal you follow". */
  why: string | null
  billCount: number
  steps: MovedStep[]
  moreSteps: number
}
/** A sub-issue that goes on in a new session, has new bills or was closed. */
export type SubIssueNewsDigest = {
  name: string
  url: string
  carried: boolean
  closed: boolean
  billCount: number
}
/** Bills that went into others, under one thing the reader follows, who now
 * follows those too. */
export type MovedOnDigest = {
  name: string
  /** Where they can read it and unfollow it. */
  url: string
  /** "You follow this proposal". */
  why: string
  moves: {
    /** "H.80 and S.33 were replaced by a new draft,", which the number the
     * bills went into ends. */
    says: string
    billId: string
    /** That number as people write it: "S.100". */
    billNumber: string
    billCourt: string
    billName: string
    /** The Legislature's own line. */
    action: string
  }[] // cap of 5
  moreMoves: number
  /** Whether they went into more than one bill. */
  several: boolean
}
/** Bills that were taken out of a proposal the reader follows, who goes on
 * following both. */
export type TakenOutDigest = {
  name: string
  url: string
  takenOut: {
    /** "H.4097 was taken out of this proposal. It is now in a separate one,",
     * which that one's name ends. */
    says: string
    name: string
    /** Its page, at the button that unfollows it. */
    url: string
    /** Who decided it, as a sentence, and why. */
    who: string
    why: string
  }[]
  /** Whether they are in more than one other proposal now. */
  several: boolean
}
/** News of a bill that carries proposals the reader follows, or that are
 * associated with a sub-issue they follow; or a correction of it. */
export type CarriedDigest = {
  /** What happened to the bill, in a sentence, or what was wrong. */
  says: string
  isWrong: boolean
  /** The proposal a correction is about, and its page. */
  name: string
  url: string
  billId: string
  billUrl: string
  /** The followed sub-issue that all of them are associated with, said once. */
  through: string | null
  items: {
    name: string
    url: string
    /** Whether the line on what it is to the reader is above, for all. */
    isSaid: boolean
    through: string | null
    says: string
    differs: string
    about: string
    /** Said of one where others in the same alert aren't checked. */
    checked: boolean
  }[]
  /** How many proposals aren't named, and the page that has them all. */
  more: number
  moreUrl: string
  who: string
  reportUrl: string
}
/** Testimony the reader cosigned whose author has edited it
 * (cosignedEditDigest.ts). One of kept, changed and returned is set. */
export type CosignedEditDigest = {
  testimonyId: string
  authorName: string
  billId: string
  billCourt: string
  billName: string
  /** The version the reader signed, where that is known. */
  signedVersion: number | null
  /** It takes the same position, so the reader's cosign still counts. */
  kept: boolean
  /** Its author changed sides, so the reader's cosign does not count toward
   * the new version. */
  changed: boolean
  /** Its author changed sides and back, which leaves the cosign as above. */
  returned: boolean
  /** "supported the bill": what it did when the reader signed it. */
  was: string
  /** "opposes the bill": what it does now. */
  now: string
}
/** New cosigns of the reader's own testimony (cosignsOfYoursDigest.ts). */
export type CosignsOfYoursDigest = {
  billId: string
  billCourt: string
  billName: string
  count: number
  /** The first few who signed, the latest first, as "Ana Lee, Ben Ito". */
  names: string
  /** How many signed besides those. */
  more: number
}
export type NotificationEmailDigest = {
  notificationFrequency: Frequency
  startDate: Date
  endDate: Date
  bills: BillDigest[] // cap of 4
  numBillsWithNewTestimony: number
  users: UserDigest[] // cap of 4
  numUsersWithNewTestimony: number
  ballotQuestions: BallotQuestionDigest[] // cap of 4
  numBallotQuestionsWithNewTestimony: number
  conferences: ConferenceDigest[] // cap of 4
  numConferencesWithNewTestimony: number
  moves: MovesDigest[] // cap of 4
  numBillsMoved: number
  /** The things followed with moved bills that are past the cap. */
  numMoreMoves: number
  subIssues: SubIssueNewsDigest[]
  movedOn: MovedOnDigest[]
  takenOut: TakenOutDigest[]
  carried: CarriedDigest[]
  cosignedEdits: CosignedEditDigest[] // cap of 6
  /** The testimony past the cap. */
  numMoreCosignedEdits: number
  cosignsOfYours: CosignsOfYoursDigest[]
}

type ConferenceUpdateRow = {
  label: string
  count: number
  /** "▲ 3", "▼ 1" or "—". */
  delta: string
}
export type ConferenceUpdateEmail = {
  /** "S.2581 / H.5366" */
  bills: string
  title: string
  conferenceUrl: string
  /** "September 21–27, 2026" */
  weekLabel: string
  sentLabel: string
  conferees: { name: string; chair: boolean }[]
  total: number
  totalDelta: string
  groups: ConferenceUpdateRow[]
  /** Each with its share of the bar, in whole percent, and its colour. */
  positions: (ConferenceUpdateRow & { width: number; color: string })[]
  changes: string[]
}
