import type { ConferenceStatus } from "../../functions/src/conferences/types"
import type { Outcome } from "./outcome"

/**
 * An issue as it is written by hand (issues.ts): a name, a description and
 * its sub-issues. Most sub-issues are committee hearings: what one is called
 * and which bills belong to it are not written here. They are the hearing's
 * topic and the bills on its agenda, read from the hearing itself (load.ts).
 */
export type IssueConfig = {
  /** The URL slug. */
  id: string
  court: number
  name: string
  description: string
  /** The id of the issue this one is a part of; its page links back to it. */
  partOf?: string
  /** What communities say they need, which the page then opens with. */
  needs?: NeedsConfig
  subIssues: SubIssueConfig[]
}

type SubIssueBase = {
  /** The anchor on the issue's page. */
  id: string
  /** Conferences whose bills grew out of a bill in the sub-issue. */
  conferenceIds?: string[]
}

/** A sub-issue that is a committee hearing: its bills are the agenda's. */
export type HearingSubIssue = SubIssueBase & {
  /** The hearing's event document id, `hearing-{EventId}`. */
  hearingId: string
  /** Only to replace the hearing's own topic, which names the sub-issue
   * otherwise. */
  name?: string
}

/** A sub-issue whose bills were chosen by hand, for a subject no one hearing
 * covers. The page says the bills were chosen. */
export type ChosenSubIssue = SubIssueBase & {
  name: string
  /** Bill ids of the issue's court, such as `H272`. */
  billIds: string[]
}

export type SubIssueConfig = HearingSubIssue | ChosenSubIssue

/** A published assessment of what a region's residents need to be healthy,
 * or the plan built on one. */
export type Assessment = {
  id: string
  /** The region it covers, as the page names it in a list. */
  place: string
  title: string
  /** Who published it. */
  by: string
  url: string
}

/** A need the assessments name. */
export type Need = {
  id: string
  name: string
  /** The ids of the assessments that list it among their priorities. */
  namedBy: string[]
  /** Where its bills are: a sub-issue on the same page, or another issue's
   * page. A need with neither has no bills on MAPLE's issue pages yet. */
  subIssueId?: string
  issueId?: string
  /** A caution on reading the count, shown with the need's sub-issue. */
  note?: string
}

/**
 * What communities say they need, counted from published assessments. All of
 * it is written by hand from the assessments themselves, each of which the
 * page links to (docs/issue-pages.md).
 */
export type NeedsConfig = {
  /** What the assessments are and how many were read. */
  intro: string
  /** How a need was counted, and where the count rests on judgment. */
  method: string
  /** Needs too rarely named to list. */
  also?: string
  assessments: Assessment[]
  needs: Need[]
}

/** A bill's most recent action in the legislature's history of it. */
export type LatestAction = {
  date: string | null
  branch: string
  action: string
}

/** A bill in a sub-issue. On a hearing's agenda its title is the agenda's.
 * The sponsor, the counts and the latest action come from MAPLE's copy of
 * the bill, and are null where MAPLE has none. */
export type IssueBill = {
  id: string
  court: number
  title: string
  /** Who filed it, as the legislature names them: a member, or the committee
   * that wrote a new draft. */
  sponsor: string | null
  counts: {
    /** Testimony, and by position. */
    total: number
    /** Co-signs of that testimony, counted apart. */
    cosigns: number
    endorse: number
    neutral: number
    oppose: number
  } | null
  latestAction: LatestAction | null
  /** Where the bill stands, read from its latest action (outcome.ts); null
   * where the action's wording isn't one the page reads. */
  outcome: Outcome | null
  /** The bill a continued bill carries on in. */
  continuedIn: string | null
}

/** Bills on one agenda that were filed under the same title, most often a
 * House bill and its Senate companion. */
export type BillGroup = {
  title: string
  bills: IssueBill[]
}

/** The hearing a sub-issue comes from. */
export type IssueHearing = {
  /** The event document id. */
  id: string
  eventId: number
  /** Epoch milliseconds. */
  startsAt: number
  /** The committee that held it, as the legislature names it. */
  committeeName: string | null
  /** The hearing's videos that have a transcript: each one's place among
   * the hearing's videos, from 1, and its transcript's id. */
  transcripts: { video: number; transcriptionId: string }[]
}

/** A conference a sub-issue links to. */
export type IssueConference = {
  court: number
  id: string
  name: string
  status: ConferenceStatus
}

export type SubIssueView = {
  id: string
  /** The name as written, else the hearing's topic in the legislature's
   * words; null where neither is known. */
  name: string | null
  /** True where the bills were chosen by hand rather than read from a
   * hearing's agenda; the sub-issue then has no hearing. */
  chosen: boolean
  /** Null for chosen bills, and where MAPLE has no record of the hearing;
   * a sub-issue with a missing hearing has no bills. */
  hearing: IssueHearing | null
  /** Groups with testimony first, then those that moved, then the rest in
   * the agenda's order. */
  groups: BillGroup[]
  billCount: number
  /** Published testimony on MAPLE across the sub-issue's bills. */
  testimonyCount: number
  conferences: IssueConference[]
}

export type IssuePageProps = {
  issue: Pick<IssueConfig, "id" | "court" | "name" | "description"> & {
    needs: NeedsConfig | null
    /** The issue this one is a part of. */
    partOf: Pick<IssueConfig, "id" | "name"> | null
  }
  subIssues: SubIssueView[]
}
