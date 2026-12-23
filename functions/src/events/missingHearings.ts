import { DateTime } from "luxon"
import { generalCourts } from "../shared/constants"
import type { Hearing } from "./types"

/** The hearings the Legislature lists that the database has no record of, by
 * the Legislature's number for each, the highest number first. */
export const missingHearingIds = (
  listed: number[],
  stored: Iterable<string>
): number[] => {
  const have = new Set(stored)
  return Array.from(new Set(listed))
    .filter(id => !have.has(`hearing-${id}`))
    .sort((a, b) => b - a)
}

/** Where a year falls against a session of the General Court. The hearings
 * search index files a hearing under the session whose two years hold the
 * year it starts in (hearings/search.ts); this applies the same rule. */
export const yearAgainstCourt = (
  year: number,
  court: number
): "before" | "in" | "after" => {
  const years = generalCourts[court]
  if (!years) throw new Error(`General Court ${court} has no years on record`)
  if (year < years.FirstYear) return "before"
  return year > years.SecondYear ? "after" : "in"
}

export type MissingHearingResult =
  | "dry_run_would_add"
  | "added"
  | "other_session"
  | "fetch_failed"

export type MissingHearingRow = {
  eventId: number
  /** The day it starts in the Legislature's time zone; "" if it was not read. */
  date: string
  committee: string
  name: string
  /** The bills on its agenda, each counted once. */
  bills: number
  status: string
  result: MissingHearingResult
  error: string
}

export type MissingHearingsRun = {
  court: number
  /** The hearing numbers to read, in the order to read them. */
  ids: number[]
  /** The Legislature's time zone, for the day a hearing starts. */
  zone: string
  getHearing: (eventId: number) => Promise<Hearing>
  /** Stores a hearing. Left out, nothing is written. */
  write?: (hearing: Hearing) => Promise<unknown>
  /** Stop once this many of the session's hearings have been found. */
  limit?: number
  /** Stop once this many hearings in a row started before the session. 0
   * reads every number given. */
  stopAfter?: number
  /** Called after each request, to go easy on the Legislature's API. */
  pause?: () => Promise<unknown>
}

const describe = (hearing: Hearing, eventId: number, start: DateTime) => {
  const { content } = hearing
  const bills = new Set(
    content.HearingAgendas.flatMap(agenda =>
      agenda.DocumentsInAgenda.map(doc => doc.BillNumber)
    )
  )
  return {
    eventId,
    date: start.toISODate() ?? "",
    committee: content.HearingHost?.CommitteeCode ?? "",
    name: content.Name ?? content.Description,
    bills: bills.size,
    status: content.Status,
    error: ""
  }
}

/**
 * Reads each hearing in turn and keeps those of the session, writing them
 * when given a way to.
 *
 * Hearing numbers rise over time, but not strictly by the day of the
 * hearing, so the walk does not end at the first hearing from before the
 * session: it ends after `stopAfter` of them in a row. A hearing from after
 * the session is passed over without counting toward that.
 */
export async function collectMissingHearings({
  court,
  ids,
  zone,
  getHearing,
  write,
  limit,
  stopAfter = 25,
  pause
}: MissingHearingsRun): Promise<MissingHearingRow[]> {
  const rows: MissingHearingRow[] = []
  let found = 0
  let older = 0

  for (const eventId of ids) {
    if (limit !== undefined && found >= limit) break

    let hearing: Hearing
    try {
      hearing = await getHearing(eventId)
    } catch (e) {
      rows.push({
        eventId,
        date: "",
        committee: "",
        name: "",
        bills: 0,
        status: "",
        result: "fetch_failed",
        error: e instanceof Error ? e.message : String(e)
      })
      await pause?.()
      continue
    }

    const start = DateTime.fromMillis(hearing.startsAt.toMillis(), { zone })
    const place = yearAgainstCourt(start.year, court)
    const row = describe(hearing, eventId, start)

    if (place === "in") {
      older = 0
      found++
      if (write) await write(hearing)
      rows.push({ ...row, result: write ? "added" : "dry_run_would_add" })
    } else {
      rows.push({ ...row, result: "other_session" })
      if (place === "before" && stopAfter > 0 && ++older >= stopAfter) break
    }
    await pause?.()
  }

  return rows
}
