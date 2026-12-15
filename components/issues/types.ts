import type { ConferenceStatus } from "../../functions/src/conferences/types"
import type { Outcome } from "./outcome"

/**
 * An issue as it is written by hand (issues.ts): a name, a description, and
 * the committee hearings that make up its sub-issues. What a sub-issue is
 * called and which bills belong to it are not written here. They are the
 * hearing's topic and the bills on its agenda, read from the hearing itself
 * (load.ts).
 */
export type IssueConfig = {
  /** The URL slug. */
  id: string
  court: number
  name: string
  description: string
  subIssues: SubIssueConfig[]
}

export type SubIssueConfig = {
  /** The anchor on the issue's page. */
  id: string
  /** The hearing's event document id, `hearing-{EventId}`. */
  hearingId: string
  /** Only to replace the hearing's own topic, which names the sub-issue
   * otherwise. */
  name?: string
  /** Conferences whose bills grew out of a bill heard at this hearing. */
  conferenceIds?: string[]
}

/** A bill's most recent action in the legislature's history of it. */
export type LatestAction = {
  date: string | null
  branch: string
  action: string
}

/** A bill on a hearing's agenda. Its title is the agenda's. The counts and
 * the latest action come from MAPLE's copy of the bill, and are null where
 * MAPLE has none. */
export type IssueBill = {
  id: string
  court: number
  title: string
  counts: {
    total: number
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
  /** Null where MAPLE has no record of the hearing; the sub-issue then has
   * no bills. */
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
  issue: Pick<IssueConfig, "id" | "court" | "name" | "description">
  subIssues: SubIssueView[]
}
