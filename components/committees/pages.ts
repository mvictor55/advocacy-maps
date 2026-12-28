import { supportedGeneralCourts } from "../../functions/src/shared"

/**
 * Which committees have a page on MAPLE (the `committeePages` flag).
 *
 * A page needs bills: a committee that has none before it and has reported
 * none has nothing to show, and its name goes to the Legislature's site as it
 * always did. Nothing here reads the database, so any component can use it;
 * load.ts reads the records these rules are applied to.
 */

/** The first session with committee pages, the issues' first
 * (issues/session.ts). */
const FIRST = 194

/** The sessions with committee pages, the newest first. */
export const committeeSessions = supportedGeneralCourts.filter(c => c >= FIRST)

/** Set up for one job or for a session's first weeks: the temporary
 * committees and subcommittees (codes in T), and the special joint ones. */
export const isTemporary = (code: string) => /^(T|SJ)/.test(code)

/** Records the Legislature has replaced and MAPLE still holds, by session:
 * Agriculture (now J45) and Elder Affairs (now J46). load.ts tells such a
 * record by its age. A link on a bill's page cannot, so it has this list. */
const REPLACED: ReadonlySet<string> = new Set(["194/J38", "194/J44"])

/** How far behind the newest record of its session a committee's may be
 * before it is taken as one the Legislature no longer lists. MAPLE reads
 * them all every day. */
const STALE_MS = 30 * 24 * 60 * 60 * 1000

/** What the rule below needs of a committee's record. */
export type Listed = {
  court: number
  code: string
  /** When MAPLE last read it from the Legislature. */
  fetchedAt: string
  /** The bills before it and those it has reported out, by its record. */
  billCount: number
}

/** Whether a committee has a page, by its record. `newest` is when the most
 * recently read record of its session was read. */
export const hasPage = (
  { court, code, fetchedAt, billCount }: Listed,
  newest: string
) =>
  mayHavePage(court, code) &&
  billCount > 0 &&
  Date.parse(newest) - Date.parse(fetchedAt) <= STALE_MS

/** Whether a committee may have a page, by its code alone: what a link to it
 * goes by. A committee with no bills passes here and has no page; its
 * address there sends the reader on to the Legislature's. */
export const mayHavePage = (court: number, code: string) =>
  committeeSessions.includes(court) &&
  !isTemporary(code) &&
  !REPLACED.has(`${court}/${code}`)
