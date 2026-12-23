import fs from "fs"
import { z } from "zod"
import { HearingScraper } from "../../functions/src/events/HearingScraper"
import {
  collectMissingHearings,
  missingHearingIds,
  MissingHearingRow
} from "../../functions/src/events/missingHearings"
import { timeZone } from "../../functions/src/malegislature"
import { currentGeneralCourt } from "../../functions/src/shared/constants"
import { courtList, parseArgs } from "./args"
import { Script } from "./types"

/**
 * Lists the hearings of a session that the Legislature has and the database
 * does not, and with --commit true adds them.
 *
 * The hourly scraper keeps only hearings from the last 8 days on, so a
 * hearing it missed while it was coming up is never fetched again. This reads
 * each missing hearing the way the scraper does and writes the same record.
 * It does not fetch videos or start transcriptions: see docs/hearing-backfill.md.
 *
 *   yarn firebase-admin run-script backfillMissingHearings --env dev
 *   yarn firebase-admin run-script backfillMissingHearings --env dev --commit true
 */

/** Between requests to the Legislature's API. */
const PAUSE_MS = 250

const flag = z
  .union([z.boolean(), z.string()])
  .optional()
  .transform(value => value === true || value === "true")

const Args = z.object({
  court: z.coerce.number().int().positive().default(currentGeneralCourt),
  commit: flag,
  /** Needed with --commit true to write to production. */
  allowProd: flag,
  /** Only these hearing numbers, e.g. --ids 5146,5162. The list has the same
   * shape as a list of courts: whole numbers with commas and no spaces. */
  ids: courtList.optional(),
  /** Stop once this many of the session's hearings have been found. */
  limit: z.coerce.number().int().positive().optional(),
  /** Stop after this many hearings in a row from before the session; 0 reads
   * every missing hearing the Legislature lists, across every session. */
  stopAfter: z.coerce.number().int().min(0).default(25),
  /** A CSV of every hearing read. */
  output: z.string().optional()
})

const COLUMNS: (keyof MissingHearingRow)[] = [
  "eventId",
  "date",
  "committee",
  "bills",
  "status",
  "result",
  "name",
  "error"
]

const csv = (rows: MissingHearingRow[]) =>
  [
    COLUMNS.join(","),
    ...rows.map(row =>
      COLUMNS.map(key => `"${String(row[key]).replace(/"/g, '""')}"`).join(",")
    )
  ].join("\n") + "\n"

export const script: Script = async ({ db, args }) => {
  const { court, commit, allowProd, ids, limit, stopAfter, output } = parseArgs(
    Args,
    args
  )

  if (commit && args.env === "prod" && !allowProd)
    throw new Error(
      "This would write to production. Run it on dev first; to write to production, add --allowProd true."
    )

  const scraper = new HearingScraper()
  const stored = new Set(
    (
      await db
        .collection("events")
        .where("type", "==", "hearing")
        .select()
        .get()
    ).docs.map(doc => doc.id)
  )

  let candidates: number[]
  if (ids) {
    const have = ids.filter(id => stored.has(`hearing-${id}`))
    if (have.length)
      console.log(`Already in the database, left alone: ${have.join(", ")}`)
    candidates = missingHearingIds(ids, stored)
  } else {
    const listed = await scraper.listEvents()
    candidates = missingHearingIds(
      listed.map(item => item.EventId),
      stored
    )
    console.log(
      `The Legislature lists ${listed.length} hearings and the database holds ${stored.size}. ` +
        `${candidates.length} of those listed are not in the database, counting every session.`
    )
  }

  const rows = await collectMissingHearings({
    court,
    ids: candidates,
    zone: timeZone,
    getHearing: eventId => scraper.getEvent({ EventId: eventId }),
    write: commit
      ? hearing => db.doc(`/events/${hearing.id}`).set(hearing, { merge: true })
      : undefined,
    limit,
    // A list given by hand is read in full.
    stopAfter: ids ? 0 : stopAfter,
    pause: () => new Promise(resolve => setTimeout(resolve, PAUSE_MS))
  })

  const found = rows.filter(
    row => row.result === "added" || row.result === "dry_run_would_add"
  )
  const failed = rows.filter(row => row.result === "fetch_failed")
  const others = rows.length - found.length - failed.length

  for (const row of found)
    console.log(
      [
        row.eventId,
        row.date,
        row.committee || "-",
        `${row.bills} bills`,
        row.status,
        row.name
      ].join("  ")
    )

  console.log(
    commit
      ? `Hearings of General Court ${court} added: ${found.length}.`
      : `Hearings of General Court ${court} missing: ${found.length}. Dry run: nothing was written. Add --commit true to write them.`
  )
  if (others)
    console.log(`Hearings from other sessions read and passed over: ${others}.`)
  if (failed.length)
    console.log(
      `Hearings that could not be read: ${failed.length}. ` +
        failed.map(row => `${row.eventId} (${row.error})`).join("; ")
    )
  if (commit && found.length)
    console.log(
      "Videos and transcripts were not fetched. See docs/hearing-backfill.md."
    )

  if (output) {
    fs.writeFileSync(output, csv(rows))
    console.log(`Wrote ${rows.length} rows to ${output}`)
  }
}
