import { ISSUES } from "components/getStarted/issues"
import { issueHolds, listCourtHearings } from "components/issues/catalog"
import { placeFromSearch } from "components/issues/placeFromSearch"
import { goesBySubIssues } from "functions/src/shared"
import type { HeardAt, Sorted } from "./billsByIssue"

/** Every hearing of a session with the bills on its agenda, from the search
 * index, as the issue pages read them, and where the bills of the issues that
 * go by sub-issues are sorted. Kept apart from the grouping so that can be
 * tested without the search index. */
export async function loadHearingsHeard(
  court: number
): Promise<{ hearings: HeardAt[]; sorted: Sorted }> {
  const hearings = await listCourtHearings(court)
  const sorted = await Promise.all(
    ISSUES.filter(issue => goesBySubIssues(court, issue.key)).map(
      async issue =>
        [
          issue.key,
          await placeFromSearch(
            court,
            issue.key,
            Array.from(
              new Set(
                hearings
                  .filter(h => issueHolds(issue, h))
                  .flatMap(h => h.billIds)
              )
            )
          )
        ] as const
    )
  )
  return { hearings, sorted: new Map(sorted) }
}
