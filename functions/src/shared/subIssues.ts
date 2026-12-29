import {
  sortedByNumber,
  sortedByTitle,
  SortedPlace,
  titleMark
} from "./sortedBills"
import { SUB_ISSUE_LIST } from "./subIssueList"

/**
 * The sub-issues people follow from one session to the next. A sub-issue is a
 * subject; a hearing is an event, which can take up several.
 *
 * Every issue goes by these from the 194th session on, whose bills were sorted
 * into them one by one (sortedBills/). Before it the parts of an issue are its
 * hearings: what one committee heard on one day.
 *
 * The list, with how to add to it, is in subIssueList.ts, and what each one
 * covers in subIssueCovers.ts.
 */
export type SubIssue = {
  /** Its number, in its address and its followers' records: that of the
   * hearing it was first drawn from, or one of MAPLE's own. */
  id: number
  /** The issue it is under, by its key (ISSUE_COMMITTEES). */
  issue: IssueName
  name: string
  /** Whether its bills can only be followed one by one. */
  apart?: true
}

/**
 * The first number for a sub-issue that keeps no hearing's. The Legislature
 * numbers its hearings upward as it schedules them: about 5,800 of them in
 * the years to 2026, a few hundred a year. It would not reach a million for
 * thousands of years, so a number from here up can never be a hearing's.
 */
export const OWN_NUMBERS = 1_000_001

/** The committees that work on each issue of the guided sign-up, by the
 * Legislature's codes (components/getStarted/issues.ts). */
export const ISSUE_COMMITTEES = {
  housing: ["J28"],
  transportation: ["J27"],
  arts: ["J30"],
  "public-health": ["J16"],
  "health-costs": ["J24"],
  "mental-health": ["J18"],
  "older-adults": ["J44", "J46"],
  veterans: ["J31"],
  schools: ["J14"],
  colleges: ["J29"],
  families: ["J13"],
  energy: ["J37"],
  environment: ["J21"],
  farming: ["J45", "J38"],
  elections: ["J15"],
  courts: ["J19"],
  "public-safety": ["J22"],
  "state-government": ["J25"],
  "local-government": ["J10"],
  "public-employees": ["J23"],
  emergencies: ["J52"],
  jobs: ["J43"],
  taxes: ["J26"],
  technology: ["J33"],
  economy: ["J12"],
  consumers: ["J17"],
  insurance: ["J11"],
  cannabis: ["J50"],
  "small-business": ["J47"]
} as const satisfies Record<string, readonly string[]>

export type IssueName = keyof typeof ISSUE_COMMITTEES

/** The first session whose issues go by sub-issues, and the last whose bills
 * were sorted: a new session's are placed by their titles. */
const FIRST_BY_SUB_ISSUE = 194
export const PRIOR_COURT = 194

/** Whether the parts of the issues in a session are the sub-issues of this
 * list, and not their hearings. */
export const goesBySubIssues = (court: number) => court >= FIRST_BY_SUB_ISSUE

export const SUB_ISSUES: readonly SubIssue[] = Object.entries(
  SUB_ISSUE_LIST
).flatMap(([issue, entries]) =>
  entries.map(entry => ({ ...entry, issue: issue as IssueName }))
)

/** The sub-issues of an issue, in the order readers see. */
export const subIssuesOf = (issue: string) =>
  SUB_ISSUES.filter(s => s.issue === issue)

/** The sub-issue with a number. */
export const subIssueOf = (id: number) => SUB_ISSUES.find(s => s.id === id)

/** What each sub-issue covers, in a sentence, by its number. */
export const coversOf = async () => (await import("./subIssueCovers")).default

/** The sub-issue with a number, if a reader can follow it. */
export const subIssueToFollow = (id: number) =>
  SUB_ISSUES.find(s => s.id === id && !s.apart)

type Titled = { id: string; title: string }

/** Where a bill is by its subject, whichever committee has it. */
type Place = SortedPlace & { issue: IssueName }

/**
 * Where a bill was sorted or, in a new session, where last session's bills of
 * the same title were. Null for a bill nobody has sorted. Guessing from the
 * words of a title put half of last session's bills in the wrong place, and
 * followers would be sent them.
 */
export async function placeOf(
  court: number,
  { id, title }: Titled
): Promise<Place | null> {
  const place =
    (await sortedByNumber(court)).places.get(id) ??
    (court > PRIOR_COURT
      ? (await sortedByTitle(PRIOR_COURT)).places.get(titleMark(title))
      : undefined)
  // Every issue on the lists is one of ours (sortedBills/sorted.test.ts).
  return (place as Place | undefined) ?? null
}

/** The issue a bill belongs to by its subject. Null for a bill nobody has
 * sorted: it belongs to its committee's issue. */
export const homeOf = async (
  court: number,
  bill: Titled
): Promise<IssueName | null> => (await placeOf(court, bill))?.issue ?? null

/** Where a proposal was sorted, by the first of its bills that was. */
export async function placeOfAny(
  court: number,
  bills: Titled[]
): Promise<Place | null> {
  for (const bill of bills) {
    const place = await placeOf(court, bill)
    if (place) return place
  }
  return null
}

/** The issue a proposal belongs to. */
export const homeOfAny = async (
  court: number,
  bills: Titled[]
): Promise<IssueName | null> => (await placeOfAny(court, bills))?.issue ?? null

/** Whether a bill covers many subjects, as a budget or a bond bill does, and
 * so is in no part of any issue. */
export const coversMany = async (court: number, id: string) =>
  (await sortedByNumber(court)).many.has(id)

/**
 * Which part of an issue each of some bills of a session goes under. A bill
 * nobody has sorted is left out, to be shown as that, and so is one that
 * belongs to another issue.
 */
export async function placeUnder(
  court: number,
  issue: string,
  bills: Titled[]
): Promise<Map<string, number>> {
  const placed = new Map<string, number>()
  for (const bill of bills) {
    const place = await placeOf(court, bill)
    if (place?.issue === issue) placed.set(bill.id, place.part)
  }
  return placed
}

/** The record of a sub-issue in what a reader follows. */
export const subIssueTopicName = (court: number, id: number) =>
  `sub-issue-${court}-${id}`
