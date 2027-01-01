import { OTHER_PART, subIssueOf } from "../../functions/src/shared"
import {
  byNumber,
  Difference,
  differencesAmong,
  proposalOf
} from "../../functions/src/shared/proposals"
import words from "../../public/locales/en/issues.json"

/** One bill with one sub-issue that AI was unsure of and nobody has checked. */
export type UnsurePick = {
  id: string
  title: string
  issue: string
  part: number
  reason?: string
  /** The laws the bill would change that the Legislature's site doesn't have. */
  missingLaws?: readonly string[]
  /** The bills with its text, itself among them. */
  proposal?: readonly string[] | null
}

/** Two bills of one proposal, where one adds or leaves out something and AI
 * could not tell whether they would still do the same thing. */
export type UnsureMatch = {
  bills: readonly [string, string]
  title: string
  /** How the bills of the proposal differ (shared/proposals/differences.ts). */
  differences?: readonly Difference[]
  why: string
  /** The bills of the proposal, by number. */
  proposal?: readonly string[] | null
}

/** H1508 as people write it: "H.1508". */
const named = (id: string) => `${id[0]}.${id.slice(1)}`
const onLegislature = (court: number, id: string) =>
  `https://malegislature.gov/Bills/${court}/${id}`

/** A line for each sub-issue of a proposal to check, by issue. The last column
 * is the person's. */
export function subIssueRows(
  court: number,
  picks: readonly UnsurePick[],
  site: string
): Record<string, string>[] {
  const found = new Map<string, UnsurePick & { bills: readonly string[] }>()
  for (const pick of picks) {
    const bills = proposalOf(pick)
    const key = `${bills[0]} ${pick.issue} ${pick.part}`
    if (!found.has(key)) found.set(key, { ...pick, bills })
  }
  const name = (issue: string) =>
    (words.catalog.issues as Record<string, string>)[issue] ?? issue
  return [...found.values()]
    .sort(
      (a, b) =>
        name(a.issue).localeCompare(name(b.issue)) ||
        a.part - b.part ||
        byNumber(a.bills[0], b.bills[0])
    )
    .map(({ bills, title, issue, part, reason, missingLaws }) => ({
      Bills: bills.map(named).join(", "),
      Title: title,
      Issue: name(issue),
      "Sub-issue":
        part === OTHER_PART ? "Other" : subIssueOf(part)?.name ?? String(part),
      "Why AI picked it": reason ?? "",
      "Laws AI could not find": (missingLaws ?? []).join("; "),
      "On MAPLE": `${site}/issues/${court}/proposals/${bills[0]}`,
      "The bill": onLegislature(court, bills[0]),
      "Your answer: yes, no, or the right sub-issue": ""
    }))
}

/** A line for each two bills to compare. */
export const matchRows = (
  court: number,
  matches: readonly UnsureMatch[],
  site: string
): Record<string, string>[] =>
  [...matches]
    .sort((a, b) => byNumber(a.bills[0], b.bills[0]))
    .map(({ bills, title, differences = [], why, proposal }) => {
      const [first, second] = bills
      const page = `${site}/issues/${court}/proposals/${proposal?.[0] ?? first}`
      return {
        "First bill": named(first),
        "Second bill": named(second),
        Title: title,
        "What differs": differencesAmong(differences, bills)
          .map(
            ({ what, says }) =>
              `${what}: ${named(first)} “${says[first]}”; ` +
              `${named(second)} “${says[second]}”`
          )
          .join("\n"),
        "Why AI is unsure": why,
        "On MAPLE": page,
        "Their texts side by side": `${page}/compare?from=${first}&to=${second}`,
        "The first": onLegislature(court, first),
        "The second": onLegislature(court, second),
        "Your answer: same or different": ""
      }
    })
