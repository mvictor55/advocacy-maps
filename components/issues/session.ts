import { DateTime } from "luxon"
import {
  generalCourts,
  nextSessionDay,
  supportedGeneralCourts
} from "../../functions/src/shared"
import { timeZone } from "../db/events"

/** A session by its years, "2025–2026": what a reader knows it by. The
 * court's number stands in where its years are not on record. */
export const sessionYears = (court: number) => {
  const years = generalCourts[court]
  return years ? `${years.FirstYear}–${years.SecondYear}` : String(court)
}

/** The first session the issues are drawn up for: getStarted/issues.ts was
 * written from its hearings. */
const FIRST = 194

/** The sessions with issue pages, the newest first. */
export const issueSessions = supportedGeneralCourts.filter(c => c >= FIRST)

/** The start of the day the next session begins, in Massachusetts. */
const nextBegins = (court: number) => {
  const day = nextSessionDay(court)
  return day === null ? null : DateTime.fromISO(day, { zone: timeZone })
}

/** The last day of a session. */
export const lastDayOf = (court: number) =>
  nextBegins(court)?.minus({ days: 1 }) ?? null

/**
 * Whether a session is over. Bills do not carry over from one to the next, so
 * one that had not passed by then is dead, and a page that asks for testimony
 * on it would be asking for nothing.
 */
export const sessionOver = (court: number, now = Date.now()) => {
  const next = nextBegins(court)
  return next !== null && now >= next.toMillis()
}

/**
 * Whether the issues' address has to name a session. The only session with
 * issue pages needs no naming. Once there are two, /issues alone opens on
 * whichever has bills to show (opening.ts), so an address that means one of
 * them says which.
 */
export const namedInAddress = (court: number) =>
  issueSessions.length > 1 || court !== issueSessions[0]

/** The issues' address for a session. */
export const catalogHref = (
  court: number,
  { q, hash }: { q?: string; hash?: string } = {}
) => {
  const query = new URLSearchParams({
    ...(namedInAddress(court) ? { session: String(court) } : {}),
    ...(q ? { q } : {})
  }).toString()
  return `/issues${query ? `?${query}` : ""}${hash ? `#${hash}` : ""}`
}
