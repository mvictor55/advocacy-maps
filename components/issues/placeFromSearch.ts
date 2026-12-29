import { placeUnder, PRIOR_COURT } from "../../functions/src/shared"
import { PAGE, query } from "../getStarted/hearings"

/** The titles of some bills of a session, from the search index. */
async function readTitles(court: number, ids: string[]) {
  if (ids.length === 0) return new Map<string, string>()
  const pages = await query<{ number: string; title: string }>(
    Array.from({ length: Math.ceil(ids.length / PAGE) }, (_, page) => ({
      collection: "bills",
      q: "*",
      filter_by: `court:=${court} && number:=[${ids.join(",")}]`,
      per_page: PAGE,
      page: page + 1,
      include_fields: "number,title"
    }))
  )
  return new Map(
    pages.flatMap(({ hits }) =>
      (hits ?? []).map(({ document: b }) => [b.number, b.title] as const)
    )
  )
}

/**
 * Which part of an issue each of some bills is under, in an issue that goes by
 * sub-issues (functions/src/shared/subIssues.ts). For what runs in a reader's
 * browser, the tour and a legislator's page: it reads the search index, where
 * the issue pages read the bills themselves.
 */
export async function placeFromSearch(
  court: number,
  issue: string,
  billIds: string[]
) {
  // Titles tell only where a new session's bill goes, by last session's.
  const titles =
    court > PRIOR_COURT ? await readTitles(court, billIds) : new Map()
  return placeUnder(
    court,
    issue,
    billIds.map(id => ({ id, title: titles.get(id) ?? "" }))
  )
}
