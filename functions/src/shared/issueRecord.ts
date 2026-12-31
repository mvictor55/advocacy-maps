import { IssueKey, ISSUES, issueOfCommittee } from "./issues"

/**
 * The official record and MAPLE's sorting, told apart.
 *
 * The Legislature sends a bill to a committee: that is the record. MAPLE
 * matches committees to issues (ISSUE_COMMITTEES), and sorts each proposal into
 * sub-issues by what it would change (subIssues.ts), which can be another
 * issue's. A proposal is in its committee's issue and in the issue of each of
 * its sub-issues, and the pages of the issues listed here say which of the two
 * it is, beside every proposal.
 *
 * Only a committee that is some issue's own counts (issueOfCommittee). Those
 * that take bills on every subject, such as Ways and Means, Rules, Steering
 * and Policy, or Bills in the Third Reading, are no issue's.
 */

/** The issues whose pages show the record: every one. To switch one off, leave
 * its key out here: nothing else needs changing. */
export const RECORD_ISSUES: readonly IssueKey[] = ISSUES.map(({ key }) => key)

export const showsRecord = (issue: string) =>
  (RECORD_ISSUES as readonly string[]).includes(issue)

/** The issues the record also puts a proposal in, beside those it is sorted
 * into (`about`), given the codes of the committees that heard it: those the
 * committees work on, whose pages list it. MAPLE's own choices are
 * chosenIn's. */
export const alsoIn = (
  about: readonly IssueKey[],
  heardBy: readonly (string | null)[]
): IssueKey[] =>
  Array.from(
    new Set(
      heardBy.flatMap(code => {
        const issue = issueOfCommittee(code)
        return issue && !about.includes(issue) ? [issue] : []
      })
    )
  )

/** The second places MAPLE chose, by session and issue: proposals whose text
 * also changes that issue, though no committee of it heard them. A person said
 * yes to each (docs/also-in.md). A proposal is here under every bill number it
 * had then, and not where a hearing puts it already.
 *
 * H.5464 was sent to the Revenue Committee, but MAPLE's copy of it names no
 * committee, so the Taxes page finds it by this. The pages see from its
 * history that the record puts it there, and say so. */
const CHOSEN: Partial<
  Record<number, Partial<Record<IssueKey, readonly string[]>>>
> = {
  194: {
    housing: [
      ...["H1892", "H1941", "H5031", "H1970", "S1067", "H1947", "H5508"],
      ...["H4752", "H101", "H2479", "S1524", "H4024", "H1279"],
      ...["S768", "S2738", "S2919", "H1345", "S753", "H1283", "H1145"],
      ...["S731", "H1332", "S833", "H2301", "H5374", "H5671", "H3253"],
      "S2069"
    ],
    taxes: ["H5464", "S1434", "H144", "S93", "H178"],
    "public-safety": ["H3027", "H3188"],
    transportation: ["S2038", "S2079", "H3080", "S1951", "S733"],
    economy: ["S2042"],
    technology: ["H3119", "S1996"],
    insurance: ["H3025"],
    "public-health": ["H3103"],
    energy: ["H3040", "S1969"],
    environment: ["H3934"]
  }
}

/** The bills of a session MAPLE chose to list under an issue as well. */
export const chosenFor = (court: number, issue: IssueKey): readonly string[] =>
  CHOSEN[court]?.[issue] ?? []

/** The issues MAPLE chose to list a proposal under as well, by any of its
 * bill numbers. */
export const chosenIn = (
  court: number,
  numbers: readonly string[]
): IssueKey[] =>
  (Object.entries(CHOSEN[court] ?? {}) as [IssueKey, readonly string[]][])
    .filter(([, bills]) => numbers.some(id => bills.includes(id)))
    .map(([issue]) => issue)

/** Whether an issue's page opens another's proposals to that issue's parts:
 * Taxes does Housing's, having many. */
export const opensTo = (issue: string, about: string) =>
  issue === "taxes" && about === "housing"

/** One place a proposal is found on MAPLE, and what puts it there. */
export type IssuePlaceOf = {
  issue: IssueKey
  /** Its part of the issue, for a place MAPLE sorted it into: null where
   * nobody has sorted it yet. Absent for a place by the record. */
  part?: number | null
  /** Whether a person has checked that place. */
  checked?: true
  /** The committee whose hearing or keeping puts it there, by code; absent
   * for a place MAPLE sorted it into. */
  committeeCode?: string
  /** Whether MAPLE chose it as well (chosenIn). */
  chosen?: true
}

/**
 * Every place a proposal is found, those by the record first.
 *
 * - The issue of each committee that heard it or, before any did, of the one
 *   it was sent to.
 * - Each sub-issue MAPLE sorted it into, whichever issue has that.
 * - An issue MAPLE chose to list it under as well.
 */
export function placesOf(
  committeeCodes: readonly (string | null)[],
  sorted: readonly { issue: IssueKey; part: number | null; checked?: true }[],
  chosen: readonly IssueKey[] = []
): IssuePlaceOf[] {
  const byRecord: IssuePlaceOf[] = []
  for (const code of committeeCodes) {
    const issue = issueOfCommittee(code)
    if (code && issue && !byRecord.some(place => place.issue === issue))
      byRecord.push({ issue, committeeCode: code })
  }
  const places = [
    ...byRecord,
    ...sorted.map(
      ({ issue, part, checked }): IssuePlaceOf => ({
        issue,
        part,
        ...(checked && { checked })
      })
    )
  ]
  return [
    ...places,
    ...chosen
      .filter(issue => !places.some(place => place.issue === issue))
      .map((issue): IssuePlaceOf => ({ issue, chosen: true }))
  ]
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
