import { DateTime } from "luxon"
import {
  generalCourts,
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

/** The start of the day the next session begins, which is when this one is
 * over: the first Wednesday of January after its second year (Constitution
 * of the Commonwealth, Amendments, Article X). */
const nextBegins = (court: number) => {
  const years = generalCourts[court]
  if (!years) return null
  const newYear = DateTime.fromObject(
    { year: years.SecondYear + 1, month: 1, day: 1 },
    { zone: timeZone }
  )
  return newYear.plus({ days: (3 - newYear.weekday + 7) % 7 })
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
