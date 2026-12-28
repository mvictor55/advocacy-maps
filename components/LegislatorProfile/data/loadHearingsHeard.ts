import { ISSUES } from "components/getStarted/issues"
import { hearingsOn, listCourtHearings } from "components/issues/catalog"
import { placeFromSearch } from "components/issues/placeFromSearch"
import { Homes, readHomes } from "components/issues/sortedInto"
import { goesBySubIssues } from "functions/src/shared"
import type { HeardAt, Sorted } from "./billsByIssue"

/** Every hearing of a session with the bills on its agenda, from the search
 * index, as the issue pages read them, the issue of each bill someone sorted,
 * and where the bills of the issues that go by sub-issues are. Kept apart from the grouping so that can be
 * tested without the search index. */
export async function loadHearingsHeard(
  court: number
): Promise<{ hearings: HeardAt[]; homes: Homes; sorted: Sorted }> {
  const [hearings, homes] = await Promise.all([
    listCourtHearings(court),
    readHomes(court)
  ])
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
                hearingsOn(issue, hearings, homes).flatMap(h => h.billIds)
              )
            )
          )
        ] as const
    )
  )
  return { hearings, homes, sorted: new Map(sorted) }
}
