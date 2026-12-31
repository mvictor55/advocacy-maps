import { onSchedule } from "firebase-functions/v2/scheduler"
import { isEqual } from "lodash"
import { billIssuesEnabled } from "../environment"
import { db } from "../firebase"
import { currentGeneralCourt, IssuePlace } from "../shared"
import { placeSession, SessionBill, SessionHearing } from "./placeSession"

/**
 * Keeps each bill's places among the issues on the bill (`issuePlaces`), once
 * a day, for the bill search's issue filter. The search index takes them from
 * there: a bill whose places change is indexed again by its own trigger
 * (bills/search.ts).
 *
 * The session's bills and MAPLE's hearings are read once, without the bills'
 * text, and only what changed is written. The scraper and the jobs that
 * process bills write their own fields alone, so they leave this one as it
 * is.
 *
 * It runs only where the server-side switch is on (environment.ts). Off, it
 * reads and writes nothing.
 */

/**
 * The first session whose bills can be placed. The issues' committees and the
 * hearings they list (shared/issues.ts) were read for the 194th; an earlier
 * session needs its own read first (docs/issue-pages.md, "Earlier sessions").
 * This is the only place that names a session: the bill search offers the
 * issue filter for whichever sessions have been placed.
 */
export const FIRST_PLACED = 194

type StoredBill = SessionBill & { issuePlaces?: IssuePlace[] }

export const readBills = async (court: number): Promise<StoredBill[]> => {
  const found = await db
    .collection(`generalCourts/${court}/bills`)
    .select(
      "content.Title",
      "history",
      "hearingIds",
      "currentCommittee.id",
      "proposal",
      "subIssues",
      "issuePlaces"
    )
    .get()
  return found.docs.map(doc => ({
    id: doc.id,
    title: String(doc.get("content.Title") ?? "").trim(),
    history: ((doc.get("history") ?? []) as { Action?: string }[]).map(
      ({ Action }) => ({ Action: Action ?? "" })
    ),
    hearingIds: doc.get("hearingIds") ?? [],
    currentCommittee: doc.get("currentCommittee") ?? undefined,
    proposal: doc.get("proposal") ?? null,
    subIssues: doc.get("subIssues") ?? undefined,
    issuePlaces: doc.get("issuePlaces") ?? undefined
  }))
}

export const readHearings = async (): Promise<SessionHearing[]> => {
  const found = await db
    .collection("events")
    .where("type", "==", "hearing")
    .select(
      "startsAt",
      "content.EventId",
      "content.HearingHost",
      "content.HearingAgendas"
    )
    .get()
  return found.docs.map(doc => {
    const agendas = (doc.get("content.HearingAgendas") ?? []) as {
      DocumentsInAgenda?: { BillNumber?: string; Title?: string }[] | null
    }[]
    return {
      eventId: doc.get("content.EventId"),
      startsAt: doc.get("startsAt")?.toMillis() ?? 0,
      host: doc.get("content.HearingHost") ?? undefined,
      bills: agendas.flatMap(agenda =>
        (agenda.DocumentsInAgenda ?? []).flatMap(({ BillNumber, Title }) =>
          BillNumber ? [{ id: BillNumber, title: Title ?? "" }] : []
        )
      )
    }
  })
}

export type PlacesReport = {
  bills: number
  /** Those under an issue. */
  placed: number
  /** Those under an issue and none of its sub-issues. */
  withoutPart: number
  changed: number
}

/** Works out the places of a session's bills and writes those that changed;
 * with `dryRun`, only says how many would. */
export async function updatePlaces(
  court: number,
  { dryRun = false }: { dryRun?: boolean } = {}
): Promise<PlacesReport> {
  if (court < FIRST_PLACED)
    throw Error(
      `The issues have not been read for session ${court} yet; the first is ${FIRST_PLACED}`
    )
  const [bills, hearings] = await Promise.all([
    readBills(court),
    readHearings()
  ])
  const places = await placeSession(court, bills, hearings)
  const changed = bills.filter(
    ({ id, issuePlaces }) => !isEqual(places.get(id), issuePlaces)
  )
  if (!dryRun && changed.length > 0) {
    const writer = db.bulkWriter()
    const failed: string[] = []
    writer.onWriteError(error => {
      if (error.failedAttempts < 5) return true
      failed.push(error.documentRef.path)
      return false
    })
    for (const { id } of changed)
      writer
        // An update, so that a bill deleted meanwhile is not made again.
        .update(db.doc(`generalCourts/${court}/bills/${id}`), {
          issuePlaces: places.get(id)
        })
        // Counted above, and reported once the rest are written.
        .catch(() => undefined)
    await writer.close()
    if (failed.length > 0)
      throw Error(
        `Could not write the issues of ${failed.length} bills: ${failed
          .slice(0, 10)
          .join(", ")}`
      )
  }
  const placed = [...places.values()].filter(own => own.length > 0)
  return {
    bills: bills.length,
    placed: placed.length,
    withoutPart: placed.filter(own => own.every(({ part }) => part === null))
      .length,
    changed: changed.length
  }
}

export async function updateIssues(court = currentGeneralCourt) {
  if (!billIssuesEnabled()) {
    console.log("BILL_ISSUES is not on for this project; nothing to do")
    return
  }
  const { bills, placed, withoutPart, changed } = await updatePlaces(court)
  console.log(
    `${placed} of ${bills} bills of the ${court}th session are under an issue ` +
      `(${withoutPart} of them under no part of it); ${changed} changed`
  )
}

export const updateBillIssues = onSchedule(
  {
    // 6:43 AM every day, before the followers' job and the digests.
    schedule: "43 6 * * *",
    timeZone: "America/New_York",
    memory: "1GiB",
    timeoutSeconds: 540
  },
  () => updateIssues()
)
