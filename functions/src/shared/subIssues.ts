import type { Picked } from "./picks"
import {
  ListedKind,
  MANY,
  mergePlaces,
  PERSON,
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
  "public-safety": ["J22", "J52"],
  "state-government": ["J25"],
  "local-government": ["J10"],
  "public-employees": ["J23"],
  jobs: ["J43"],
  taxes: ["J26"],
  technology: ["J33"],
  economy: ["J12", "J47"],
  consumers: ["J17"],
  insurance: ["J11"],
  cannabis: ["J50"]
} as const satisfies Record<string, readonly string[]>

export type IssueName = keyof typeof ISSUE_COMMITTEES

export const isIssueName = (key: unknown): key is IssueName =>
  typeof key === "string" && Object.keys(ISSUE_COMMITTEES).includes(key)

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

/** What says where a bill belongs, but for its number: AI's picks where it has
 * read the bill, and the title. */
export type ToPlace = { title: string; picked?: Picked | null }
type Titled = ToPlace & { id: string }

/** One place a bill has by what it would change, whichever committee has it. */
export type Place = SortedPlace & { issue: IssueName }

/**
 * Where a bill was sorted, every place of it: by the lists of its session, or by
 * what AI picked when it was filed or, in a new session where AI has not read
 * it, where last session's bills of the same title were. None for a bill nobody
 * has sorted, and for one of a kind that has no sub-issue (kindOfBill). Guessing from the words of a title put half of last session's bills in the
 * wrong place, and followers would be sent them.
 */
export async function placesOfBill(
  court: number,
  { id, title, picked }: Titled
): Promise<readonly Place[]> {
  if (await kindOfBill(court, { id, picked })) return []
  const places =
    (await sortedByNumber(court)).places.get(id) ??
    picked?.places ??
    (court > PRIOR_COURT
      ? (await sortedByTitle(PRIOR_COURT)).places.get(titleMark(title))
      : undefined)
  // Every issue on the lists is one of ours (sortedBills/sorted.test.ts).
  return (places as readonly Place[] | undefined) ?? []
}

/** The places of some bills together, each once: those of a proposal, which has
 * the sub-issues of all its bills and of what it replaced or had attached. */
export const placesOfAll = async (
  court: number,
  bills: readonly Titled[]
): Promise<Place[]> =>
  mergePlaces(await Promise.all(bills.map(bill => placesOfBill(court, bill))))

/** The issues a bill belongs to by its sub-issues. None for a bill nobody has
 * sorted: it belongs to its committee's issue. */
export const homesOf = async (
  court: number,
  bill: Titled
): Promise<IssueName[]> =>
  Array.from(new Set((await placesOfBill(court, bill)).map(p => p.issue)))

/** The kind of a bill that has no sub-issue: one that covers many subjects, as a
 * budget or a bond bill does, or one about one named person, as a sick leave
 * bank is. Null for any other. AI drafted the list of those about one person,
 * and nobody has checked it. */
export const kindOfBill = async (
  court: number,
  { id, picked }: Pick<Titled, "id" | "picked">
): Promise<ListedKind | null> => {
  const { many, person, places } = await sortedByNumber(court)
  if (many.has(id)) return MANY
  if (person.has(id)) return PERSON
  return places.has(id) ? null : picked?.kind ?? null
}

/**
 * The parts of an issue each of some bills of a session goes under. A bill
 * nobody has sorted is left out, to be shown as that, and so is one with
 * nothing in the issue.
 */
export async function placeUnder(
  court: number,
  issue: string,
  bills: readonly Titled[]
): Promise<Map<string, number[]>> {
  const placed = new Map<string, number[]>()
  for (const bill of bills) {
    const parts = (await placesOfBill(court, bill))
      .filter(place => place.issue === issue)
      .map(place => place.part)
    if (parts.length > 0) placed.set(bill.id, parts)
  }
  return placed
}

/** The record of a sub-issue in what a reader follows. */
export const subIssueTopicName = (court: number, id: number) =>
  `sub-issue-${court}-${id}`
