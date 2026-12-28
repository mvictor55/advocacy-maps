import { goesBySubIssues, ISSUE_COMMITTEES } from "./subIssues"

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
  /** Hearings other committees held on the issue, by the Legislature's
   * number for each. An issue whose bills are sorted one by one has
   * whatever bills are sorted there, whichever committee heard them (homeOf in
   * subIssues.ts), and lists only a hearing wholly on it that no issue's
   * committee held, so that the hearing's own page names the issue. */
  also?: readonly number[]
  /** Hearings on a neighboring subject, which its page links to and does not
   * list. */
  seeAlso?: readonly number[]
}

/**
 * The issues, in the order the tour lists them under each topic.
 *
 * Which committee is which issue is a matter of reading the committee's name,
 * and the names of the issues are plain words for those. The hearings under
 * "also" are an editorial pick: hearings another committee held whose own
 * title names the issue (the Judiciary committee's hearing on emerging
 * technology, or the hearing on ballot questions about taxes). They were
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
    // The two on ballot questions about housing.
    also: [5598, 5597],
    // Zoning for every kind of land, home insurance, and real estate agents.
    seeAlso: [5291, 5372, 5282]
  },
  {
    key: "transportation",
    topic: "housing",
    committees: ISSUE_COMMITTEES.transportation,
    also: [5175, 5427, 5187, 5436, 5416]
  },
  { key: "arts", topic: "housing", committees: ISSUE_COMMITTEES.arts },
  // Healthcare & Human Services
  {
    key: "public-health",
    topic: "health",
    committees: ISSUE_COMMITTEES["public-health"],
    also: [5299, 5147, 5357, 5478, 5165]
  },
  {
    key: "health-costs",
    topic: "health",
    committees: ISSUE_COMMITTEES["health-costs"],
    also: [5146, 5213, 5283, 5402, 5392, 5374, 5417, 5439]
  },
  {
    key: "mental-health",
    topic: "health",
    committees: ISSUE_COMMITTEES["mental-health"],
    also: [5352]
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
    also: [5369]
  },
  // Climate, Energy & Environment
  {
    key: "energy",
    topic: "climate",
    committees: ISSUE_COMMITTEES.energy,
    also: [5344]
  },
  {
    key: "environment",
    topic: "climate",
    committees: ISSUE_COMMITTEES.environment,
    also: [5262, 5601]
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
  {
    key: "emergencies",
    topic: "democracy",
    committees: ISSUE_COMMITTEES.emergencies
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
    also: [5281, 5395]
  },
  { key: "economy", topic: "work", committees: ISSUE_COMMITTEES.economy },
  { key: "consumers", topic: "work", committees: ISSUE_COMMITTEES.consumers },
  { key: "insurance", topic: "work", committees: ISSUE_COMMITTEES.insurance },
  {
    key: "cannabis",
    topic: "work",
    committees: ISSUE_COMMITTEES.cannabis,
    also: [5602]
  },
  {
    key: "small-business",
    topic: "work",
    committees: ISSUE_COMMITTEES["small-business"]
  }
] as const satisfies readonly Issue[]

export type IssueKey = (typeof ISSUES)[number]["key"]

export const isIssue = (value: unknown): value is IssueKey =>
  ISSUES.some(issue => issue.key === value)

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
 * issue lists it among the hearings other committees held on it. */
export const issueHolds = (
  issue: Issue,
  hearing: { id: number; committeeCode: string | null }
) =>
  (hearing.committeeCode !== null &&
    issue.committees.includes(hearing.committeeCode)) ||
  (issue.also ?? []).includes(hearing.id)

/**
 * The issues that hold a hearing of a session, the one whose pages have it
 * first: where a bill heard there belongs, among several.
 *
 * An issue that goes by sub-issues lists the bills of the hearings under
 * "also", and leaves them to the issue of the committee that held each. So
 * that issue comes first, where there is one.
 */
export const issuesHolding = (
  court: number,
  hearing: { id: number; committeeCode: string | null }
): (typeof ISSUES)[number][] => {
  const holding = ISSUES.filter(issue => issueHolds(issue, hearing))
  const owner = issueOfCommittee(hearing.committeeCode)
  const lists = (key: IssueKey) => key !== owner && goesBySubIssues(court, key)
  return [
    ...holding.filter(({ key }) => !lists(key)),
    ...holding.filter(({ key }) => lists(key))
  ]
}
