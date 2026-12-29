import { ISSUE_COMMITTEES } from "./subIssues"

/** The homepage's six topics, by key (components/homepage/TopicChips.tsx). */
export type IssueTopic =
  | "education"
  | "health"
  | "climate"
  | "democracy"
  | "housing"
  | "work"

/**
 * An issue a person can choose in the guided sign-up, and where its bills
 * are heard.
 *
 * The Legislature sorts its own bills by subject: each goes to a committee,
 * and the committee hears related bills together, a hearing at a time. The
 * tour borrows both. An issue is what one committee (or two) works on, and
 * the parts of an issue are that committee's hearings, under the committee's
 * own name for each.
 */
export type Issue = {
  /** Kept in the tour's address (?issue=housing) and the key of its name in
   * getStarted.json. */
  key: string
  /** The homepage topic the issue is listed under. */
  topic: IssueTopic
  /** The codes of the committees that hear the issue's bills, as the
   * Legislature writes them. */
  committees: readonly string[]
  /** Hearings wholly on the issue that no issue's committee held, such as
   * those on ballot questions, by the Legislature's number for each. The
   * issue lists them, so that the hearing's own page names it. */
  also?: readonly number[]
  /** Parts of other issues on a neighboring subject, by number
   * (subIssueList.ts), which its page links to. */
  seeAlso?: readonly number[]
}

/**
 * The issues, in the order the tour lists them under each topic.
 *
 * Which committee is which issue is a matter of reading the committee's name,
 * and the names of the issues are plain words for those. The hearings under
 * "also" are an editorial pick: hearings of no issue's committee whose own
 * title names the issue (the hearing on ballot questions about taxes). They were
 * read from the hearings of the 2025-2026 session and need reading again for
 * each new one, as do the committees' codes if the Legislature renames a
 * committee (as it did Elder Affairs, now Aging and Independence).
 */
export const ISSUES = [
  // Housing, Transit & Community
  {
    key: "housing",
    topic: "housing",
    committees: ISSUE_COMMITTEES.housing,
    also: [5598, 5597],
    // Zoning for every kind of land, home insurance, and real estate agents.
    seeAlso: [5291, 5372, 5282]
  },
  {
    key: "transportation",
    topic: "housing",
    committees: ISSUE_COMMITTEES.transportation,
    // Electric vehicles, car and gas taxes, auto insurance, buying a car.
    seeAlso: [5175, 5427, 5187, 5416]
  },
  { key: "arts", topic: "housing", committees: ISSUE_COMMITTEES.arts },
  // Healthcare & Human Services
  {
    key: "public-health",
    topic: "health",
    committees: ISSUE_COMMITTEES["public-health"],
    // Health in schools, and cannabis safety.
    seeAlso: [5299, 5165]
  },
  {
    key: "health-costs",
    topic: "health",
    committees: ISSUE_COMMITTEES["health-costs"],
    // The insurance of state and town workers.
    seeAlso: [5206]
  },
  {
    key: "mental-health",
    topic: "health",
    committees: ISSUE_COMMITTEES["mental-health"],
    // Insurance for it.
    seeAlso: [5352]
  },
  {
    key: "older-adults",
    topic: "health",
    committees: ISSUE_COMMITTEES["older-adults"]
  },
  { key: "veterans", topic: "health", committees: ISSUE_COMMITTEES.veterans },
  // Education, Youth & Families
  { key: "schools", topic: "education", committees: ISSUE_COMMITTEES.schools },
  {
    key: "colleges",
    topic: "education",
    committees: ISSUE_COMMITTEES.colleges
  },
  {
    key: "families",
    topic: "education",
    committees: ISSUE_COMMITTEES.families,
    // Tax credits for families.
    seeAlso: [5369]
  },
  // Climate, Energy & Environment
  {
    key: "energy",
    topic: "climate",
    committees: ISSUE_COMMITTEES.energy,
    // Climate change and flooding.
    seeAlso: [5344]
  },
  {
    key: "environment",
    topic: "climate",
    committees: ISSUE_COMMITTEES.environment,
    also: [5601],
    // Clean energy goals.
    seeAlso: [5445]
  },
  { key: "farming", topic: "climate", committees: ISSUE_COMMITTEES.farming },
  // Government, Rights & Safety
  {
    key: "elections",
    topic: "democracy",
    committees: ISSUE_COMMITTEES.elections,
    also: [5603, 5632]
  },
  { key: "courts", topic: "democracy", committees: ISSUE_COMMITTEES.courts },
  {
    key: "public-safety",
    topic: "democracy",
    committees: ISSUE_COMMITTEES["public-safety"]
  },
  {
    key: "state-government",
    topic: "democracy",
    committees: ISSUE_COMMITTEES["state-government"],
    also: [5590]
  },
  {
    key: "local-government",
    topic: "democracy",
    committees: ISSUE_COMMITTEES["local-government"]
  },
  {
    key: "public-employees",
    topic: "democracy",
    committees: ISSUE_COMMITTEES["public-employees"]
  },
  // Work, Money, Business & Tech
  { key: "jobs", topic: "work", committees: ISSUE_COMMITTEES.jobs },
  {
    key: "taxes",
    topic: "work",
    committees: ISSUE_COMMITTEES.taxes,
    also: [5631]
  },
  {
    key: "technology",
    topic: "work",
    committees: ISSUE_COMMITTEES.technology,
    // Personal privacy, and unwanted sales calls.
    seeAlso: [5281, 5395]
  },
  { key: "economy", topic: "work", committees: ISSUE_COMMITTEES.economy },
  { key: "consumers", topic: "work", committees: ISSUE_COMMITTEES.consumers },
  {
    key: "insurance",
    topic: "work",
    committees: ISSUE_COMMITTEES.insurance,
    // Health insurance.
    seeAlso: [5146, 5402, 5213]
  },
  {
    key: "cannabis",
    topic: "work",
    committees: ISSUE_COMMITTEES.cannabis,
    also: [5602]
  }
] as const satisfies readonly Issue[]

export type IssueKey = (typeof ISSUES)[number]["key"]

export const isIssue = (value: unknown): value is IssueKey =>
  ISSUES.some(issue => issue.key === value)

/** Issues that were closed, and the one that has the parts of each now. Their
 * keys are in links people have shared, in searches they saved and in what a
 * legislator's page names, so a key is never used again for another issue. */
export const CLOSED_ISSUES: Readonly<Record<string, IssueKey>> = {
  emergencies: "public-safety",
  "small-business": "economy"
}

/** Parts that were moved out of an issue that stays: the issue each was in, by
 * the part's number. Places and links saved before name it there. */
export const MOVED_PARTS: Readonly<Record<number, IssueKey>> = {
  // Private health insurance, to Health care costs and insurance.
  5146: "insurance",
  5213: "insurance",
  5283: "insurance",
  5352: "insurance",
  5402: "insurance",
  1000069: "insurance",
  1000070: "insurance",
  1000071: "insurance",
  1000072: "insurance"
}

/** The issue a key names, or named when it was kept; null for any other. */
export const issueNow = (key: unknown): IssueKey | null =>
  isIssue(key) ? key : (typeof key === "string" && CLOSED_ISSUES[key]) || null

/** The issue of a key. */
export const issueOf = (key: IssueKey): Issue =>
  ISSUES.find(issue => issue.key === key)!

/** A topic's issues, in the order the tour lists them. */
export const issuesOn = (topic: IssueTopic): Issue[] =>
  ISSUES.filter(issue => issue.topic === topic)

/** The issue whose committee has a bill now; null where none of theirs does. */
export const issueOfCommittee = (code: string | null | undefined) =>
  (code &&
    ISSUES.find(issue => (issue.committees as readonly string[]).includes(code))
      ?.key) ||
  null

/** Whether an issue holds a hearing: its own committee held it, or the
 * issue lists it among those no issue's committee held. */
export const issueHolds = (
  issue: Issue,
  hearing: { id: number; committeeCode: string | null }
) =>
  (hearing.committeeCode !== null &&
    issue.committees.includes(hearing.committeeCode)) ||
  (issue.also ?? []).includes(hearing.id)

/** The issues that hold a hearing. */
export const issuesHolding = (hearing: {
  id: number
  committeeCode: string | null
}): (typeof ISSUES)[number][] =>
  ISSUES.filter(issue => issueHolds(issue, hearing))
