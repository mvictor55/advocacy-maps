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

/** The bills of some of last session's hearings, by hearing. */
async function heardAt(ids: number[]) {
  const [result] = await query<{ eventId: number; billNumbers?: string[] }>([
    {
      collection: "hearings",
      q: "*",
      filter_by: `id:=[${ids.map(id => `hearing-${id}`).join(",")}]`,
      per_page: PAGE,
      include_fields: "eventId,billNumbers"
    }
  ])
  const hearings = (result.hits ?? []).map(({ document }) => document)
  const titles = await readTitles(
    PRIOR_COURT,
    Array.from(new Set(hearings.flatMap(h => h.billNumbers ?? [])))
  )
  return new Map(
    hearings.map(h => [
      h.eventId,
      (h.billNumbers ?? []).map(id => ({ id, title: titles.get(id) ?? "" }))
    ])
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
    billIds.map(id => ({ id, title: titles.get(id) ?? "" })),
    heardAt
  )
}
