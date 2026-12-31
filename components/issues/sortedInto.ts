import {
  homesOf,
  IssueKey,
  isIssue,
  PRIOR_COURT,
  sortedByNumber
} from "../../functions/src/shared"
import { PAGE, query } from "../getStarted/hearings"

/**
 * The bills of a session that have a sub-issue, by number, each with the issues
 * those are of (homesOf in functions/src/shared/subIssues.ts). An issue has
 * these whichever committee heard them, beside what its own committees did.
 */
export type Homes = ReadonlyMap<string, readonly IssueKey[]>

type Titled = { number: string; title: string }

/** Requests for a page of bills made at once. */
const AT_ONCE = 10

/** Every bill of a session with its title, from the search index. */
async function listTitles(court: number): Promise<Titled[]> {
  const search = (page: number) => ({
    collection: "bills",
    q: "*",
    filter_by: `court:=${court}`,
    per_page: PAGE,
    page,
    include_fields: "number,title"
  })
  const [first] = await query<Titled>([search(1)])
  const pages = Math.ceil((first.found ?? 0) / PAGE)
  const rest = Array.from({ length: Math.max(0, pages - 1) }, (_, i) =>
    search(i + 2)
  )
  const read = await Promise.all(
    Array.from({ length: Math.ceil(rest.length / AT_ONCE) }, (_, i) =>
      query<Titled>(rest.slice(i * AT_ONCE, (i + 1) * AT_ONCE))
    )
  )
  return [first, ...read.flat()].flatMap(({ hits }) =>
    (hits ?? []).map(hit => hit.document)
  )
}

/** For how long a new session's answer is kept, in milliseconds. */
const KEPT = 5 * 60 * 1000
const kept = new Map<number, { at: number; homes: Promise<Homes> }>()

/** A new session's bills, placed by last session's titles. Its bills are read
 * once for every page and part that asks within a few minutes. */
function homesByTitle(court: number): Promise<Homes> {
  const known = kept.get(court)
  if (known && Date.now() - known.at < KEPT) return known.homes
  const homes = (async () => {
    const found = new Map<string, IssueKey[]>()
    for (const { number, title } of await listTitles(court)) {
      const homes = await homesOf(court, { id: number, title })
      if (homes.length > 0) found.set(number, homes)
    }
    return found
  })()
  kept.set(court, { at: Date.now(), homes })
  homes.catch(() => kept.delete(court))
  return homes
}

/** Works in a reader's browser as well as on the server. In a new session a
 * search that can't be made leaves out only the bills told by their titles. */
export async function readHomes(court: number): Promise<Homes> {
  const homes = new Map<string, readonly IssueKey[]>()
  if (court > PRIOR_COURT)
    for (const [id, issues] of await homesByTitle(court).catch(
      (): Homes => new Map()
    ))
      homes.set(id, issues)
  for (const [id, places] of (await sortedByNumber(court)).places)
    homes.set(
      id,
      Array.from(new Set(places.map(({ issue }) => issue))).filter(isIssue)
    )
  return homes
}
