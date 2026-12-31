import type { ListedKind } from "./sortedBills"
import { isIssueName, Place, subIssueOf } from "./subIssues"
import { OTHER_PART } from "./sortedBills"

/**
 * The sub-issues AI picked for a new bill, as the server stores them on the bill
 * in `subIssues` (llm/pick_sub_issues.py). A bill on a list in sortedBills goes
 * by the list, so a person's answer there stands above these.
 *
 * AI's reason for each, and whether it was unsure, are stored too and left out
 * here: they are for the person who checks (scripts/review-lists), and the site
 * never says that AI was unsure.
 */
export type Picked = {
  /** Set for a bill of a kind that has no sub-issue. */
  kind: ListedKind | null
  places: Place[]
}

type Stored = {
  kind?: unknown
  picks?: { id?: unknown; issue?: unknown }[]
}

/** What is stored on a bill, as the site uses it. A sub-issue that is gone
 * since is left out. Null for a bill AI has not read. */
export function readPicks(stored: unknown): Picked | null {
  if (!stored || typeof stored !== "object") return null
  const { kind, picks } = stored as Stored
  if (kind === "many" || kind === "one-person") return { kind, places: [] }
  const places = (Array.isArray(picks) ? picks : []).flatMap(
    ({ id, issue }): Place[] => {
      if (id === "other")
        return isIssueName(issue) ? [{ issue, part: OTHER_PART }] : []
      const subIssue = subIssueOf(Number(id))
      return subIssue ? [{ issue: subIssue.issue, part: subIssue.id }] : []
    }
  )
  return places.length > 0 ? { kind: null, places } : null
}
