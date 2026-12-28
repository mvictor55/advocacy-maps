import { chunk } from "lodash"
import {
  homedBills,
  homeOf,
  IssueKey,
  isIssue,
  PRIOR_COURT
} from "../../functions/src/shared"
import { PAGE, query } from "../getStarted/hearings"

/**
 * The bills of a session that someone sorted, by number, each with the issue
 * it belongs to (homeOf in functions/src/shared/subIssues.ts). An issue has
 * these whichever committee heard them, beside what its own committees did.
 */
export type Homes = ReadonlyMap<string, IssueKey>

/** Titles to a request. */
const TITLES = 100

/** A new session's bills with the title of one sorted last session. */
async function byLastTitles(court: number) {
  const titles = new Set((await homedBills(PRIOR_COURT)).map(b => b.title))
  const results = await query<{ number: string; title: string }>(
    chunk([...titles], TITLES).map(group => ({
      collection: "bills",
      q: "*",
      // A title is quoted with backticks, so one can't have any of its own.
      filter_by: `court:=${court} && title:=[${group
        .map(title => `\`${title.replace(/`/g, "")}\``)
        .join(",")}]`,
      per_page: PAGE,
      include_fields: "number,title"
    }))
  )
  return results.flatMap(({ hits }) => (hits ?? []).map(hit => hit.document))
}

/** Works in a reader's browser as well as on the server. In a new session a
 * search that can't be made leaves out only the bills told by their titles. */
export async function readHomes(court: number): Promise<Homes> {
  const homes = new Map<string, IssueKey>()
  for (const { id, issue } of await homedBills(court))
    if (isIssue(issue)) homes.set(id, issue)
  if (court <= PRIOR_COURT) return homes
  for (const { number, title } of await byLastTitles(court).catch(() => [])) {
    const home = await homeOf(court, { id: number, title })
    if (home) homes.set(number, home)
  }
  return homes
}
