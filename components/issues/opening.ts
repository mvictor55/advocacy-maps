import { countInCommittee } from "./histories"
import { issueSessions } from "./session"

/**
 * Which session the issues open on.
 *
 * A new session begins with no bills. They are filed through January and
 * sent to committees over the weeks after, and until then its pages would
 * list nothing. So while the newest session has no bills, /issues opens on
 * the one before, which says it is last session's and links to the new one,
 * where its sub-issues can already be followed.
 *
 * Nobody switches it over. A session "has bills" once this many of them are
 * with a committee, which is what an issue's page lists, and that is counted
 * when the page is asked for. A session has several thousand bills, and
 * committees are sent most of theirs within a few weeks, so the number moves
 * the day by little. Set it to 0 to open on the newest session whatever it
 * has.
 */
export const NEW_SESSION_BILLS = 1000

/** How long a count that fell short stands before the bills are counted
 * again. One that did not fall short stands: a session does not lose its
 * bills. */
const RECOUNT_MS = 10 * 60 * 1000

const has = new Set<number>()
const shortAt = new Map<number, number>()

/** Whether a session has bills to show (above). One that cannot be counted
 * just now is taken not to, and is counted again the next time. */
export async function hasBills(court: number, now = Date.now()) {
  if (has.has(court)) return true
  const counted = shortAt.get(court)
  if (counted !== undefined && now - counted < RECOUNT_MS) return false
  try {
    const count = await countInCommittee(court, NEW_SESSION_BILLS)
    if (count >= NEW_SESSION_BILLS) has.add(court)
    else shortAt.set(court, now)
  } catch (error) {
    console.error(`Could not count the bills of session ${court}`, error)
  }
  return has.has(court)
}

export type Opening = {
  /** The session /issues opens on where its address names none. */
  court: number
  /** The newest session, while its bills are awaited and the one before is
   * shown in its place; null once it has them, or is the only one. */
  awaited: number | null
}

export async function openingSession(now = Date.now()): Promise<Opening> {
  const [newest, before] = issueSessions
  return before === undefined || (await hasBills(newest, now))
    ? { court: newest, awaited: null }
    : { court: before, awaited: newest }
}
