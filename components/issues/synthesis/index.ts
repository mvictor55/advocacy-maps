import { record as primaryCare } from "./194-5162-S867"
import type { SynthesisRecord } from "./types"

export type { Cited, Moment, SynthesisRecord } from "./types"

/** The records made so far, by court, hearing and the thread's first bill
 * heard. A pipeline would store these beside the thread; the first is made
 * by hand and kept here, as the first issue page was. */
const RECORDS: Record<string, SynthesisRecord> = {
  "194-5162-S867": primaryCare
}

export const synthesisFor = (
  court: number,
  eventId: number,
  thread: string
): SynthesisRecord | null => RECORDS[`${court}-${eventId}-${thread}`] ?? null

export const allRecords = () => Object.entries(RECORDS)
