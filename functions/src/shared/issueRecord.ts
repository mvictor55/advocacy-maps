import { IssueKey, issueOfCommittee } from "./issues"

/**
 * The official record and MAPLE's sorting, told apart.
 *
 * The committee a bill was sent to sets its issue: that is the record. MAPLE
 * adds the sub-issue on top (subIssues.ts), which is its own work. The pages
 * of the issues listed here say which is which, beside every proposal.
 *
 * Only a committee that is some issue's own counts (issueOfCommittee). Those
 * that take bills on every subject, such as Ways and Means, Rules, Steering
 * and Policy, or Bills in the Third Reading, are no issue's.
 */

/** The issues whose pages show the record. To switch another on, add its key
 * here: nothing else needs changing. */
export const RECORD_ISSUES: readonly IssueKey[] = ["housing", "taxes"]

export const showsRecord = (issue: string) =>
  (RECORD_ISSUES as readonly string[]).includes(issue)

/** A second place that was approved: proposals mainly about one issue that some
 * committees heard are also in another. */
type SecondPlace = {
  about: IssueKey
  heardBy: readonly string[]
  also: IssueKey
}

/** The second places the pages name. Each needs a person's yes first; those
 * still to be decided are in docs/also-in.md. */
export const SECOND_PLACES: readonly SecondPlace[] = [
  // Housing proposals the Revenue committee heard.
  { about: "housing", heardBy: ["J26"], also: "taxes" }
]

/** The most places a proposal has. */
export const MOST_PLACES = 3

/** The issues a proposal is also in, beside the one it is mainly about, given
 * the codes of the committees that heard it. */
export const alsoIn = (
  about: string,
  heardBy: readonly (string | null)[]
): IssueKey[] =>
  Array.from(
    new Set(
      SECOND_PLACES.filter(
        place =>
          place.about === about &&
          place.heardBy.some(code => heardBy.includes(code))
      ).map(place => place.also)
    )
  ).slice(0, MOST_PLACES - 1)

/** Whether an issue's page opens another's proposals to that issue's parts:
 * where they have a second place there. */
export const opensTo = (issue: string, about: string) =>
  SECOND_PLACES.some(place => place.also === issue && place.about === about)

/** The proposals whose place a person has checked, by any of their bill
 * numbers in a session ("194-H1234"). None has been. Add one only when
 * somebody has read the bill and agreed with where it is. */
export const CHECKED_PLACES: ReadonlySet<string> = new Set<string>()

/** One place a proposal is found on MAPLE, and what puts it there. */
export type IssuePlaceOf = {
  issue: IssueKey
  /** Its part of the issue, for the place MAPLE sorted it into: null where
   * nobody has sorted it yet. Absent for a place by the record. */
  part?: number | null
  /** The committee whose hearing or keeping puts it there, by code; absent
   * for the place MAPLE sorted it into. */
  committeeCode?: string
}

/**
 * Every place a proposal is found, those by the record first.
 *
 * - The issue of each committee that heard it or, before any did, of the one
 *   it was sent to.
 * - The part MAPLE sorted it into, whichever issue has that.
 *
 * At most three: where the record has more, MAPLE's place is kept, and the
 * committees that heard it first.
 */
export function placesOf(
  committeeCodes: readonly (string | null)[],
  sorted: { issue: IssueKey; part: number | null } | null
): IssuePlaceOf[] {
  const byRecord: IssuePlaceOf[] = []
  for (const code of committeeCodes) {
    const issue = issueOfCommittee(code)
    if (code && issue && !byRecord.some(place => place.issue === issue))
      byRecord.push({ issue, committeeCode: code })
  }
  const own = sorted ? [{ issue: sorted.issue, part: sorted.part }] : []
  return [...byRecord.slice(0, MOST_PLACES - own.length), ...own]
}

/** Names of committees that take bills on every subject, as a bill's history
 * writes them. Being sent to one says nothing of a bill's issue. */
const GENERAL =
  /ways and means|\brules\b|steering|third reading|two branches|bonding|initiative petitions|\bethics\b/i

const SENT =
  /\b(?:referred|discharged|recommitted|committed)\b.*\bcommittees? on (?:the )?(.+?)\s*$/i

/** The committee an action sends a bill to, as the record writes its name
 * ("Revenue"), and whether that is one that takes bills on every subject; null
 * for any other action. */
export const sentToCommittee = (
  action: string
): { name: string; general: boolean } | null => {
  const name = SENT.exec(action.replace(/\s+/g, " ").trim())?.[1]
  return name ? { name, general: GENERAL.test(name) } : null
}

/** A committee's name as a line of text gives it: "Joint Committee on the
 * Judiciary", or "The Judiciary" in a bill's history, is "Judiciary
 * Committee". One whose name is not of that form is left as it is. */
export const committeeInText = (name: string) => {
  const parts =
    /^(?:joint |(senate |house ))?committee on (?:the )?(.+)$/i.exec(name)
  if (parts) return `${parts[1] ?? ""}${parts[2]} Committee`
  return /committee/i.test(name)
    ? name
    : `${name.replace(/^the /i, "")} Committee`
}
