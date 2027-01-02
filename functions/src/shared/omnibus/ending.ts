import { becameLaw, CONFERENCE, ENGROSSED, TO_GOVERNOR } from "../stage"
import type { Carrier } from "./types"

/**
 * What became of a bill that carries others' proposals, read from the
 * Legislature's record.
 */
export type Ending =
  | { how: "undecided" }
  /** Its session ended before it became law. */
  | { how: "died" }
  | {
      /** `inPart` where the Governor signed some of it and vetoed the rest. */
      how: "law" | "inPart"
      /** The number that became law. */
      bill: string
      /** Which law it is, "Chapter 73 of the Acts of 2025", and the day. */
      act: string | null
      date: string | null
    }

/** What is read of a bill's record: its actions, the latest last, with the
 * branch that took each and the day. */
export type BillRecord = {
  actions: readonly string[]
  branches?: readonly string[]
  dates?: readonly (string | null)[]
  lastDate?: string | null
}

const ACT = /chapter \d+ of the (?:acts|resolves) of \d{4}/i
const VETOED = /\bvetoed\b|governor returned to the (?:house|senate)/i
/** The Governor has ten days to sign a bill, also one sent up as the session
 * ends; two more are for the record to say so. */
export const DAYS_TO_SIGN = 12
const IN_PART = /\bsigned \(?in part\)?/i

const dayOf = ({ dates }: BillRecord, at: number) =>
  dates?.[at]?.slice(0, 10) ?? null

/** The ending in the records of a carrier's texts and of whatever numbers those
 * lead on to. `over` is whether the session is, and `tooLate` whether the
 * Governor's days to sign are over too: until then, a bill sent up before the
 * session ended can still become law. */
export function endingOf(
  records: Iterable<readonly [string, BillRecord]>,
  over: boolean,
  tooLate = over
): Ending {
  let sentUp = false
  for (const [bill, record] of records) {
    const { actions, lastDate } = record
    sentUp ||=
      actions.some(action => TO_GOVERNOR.test(action)) &&
      !actions.some(action => VETOED.test(action))
    const at = actions.findIndex(becameLaw)
    if (at >= 0)
      return {
        how: IN_PART.test(actions[at]) ? "inPart" : "law",
        bill,
        act: ACT.exec(actions[at])?.[0] ?? null,
        date: dayOf(record, at) ?? lastDate?.slice(0, 10) ?? null
      }
  }
  return { how: tooLate || (over && !sentUp) ? "died" : "undecided" }
}

/** One of a carrier's texts as it stands: the day it was posted, and the day
 * its own chamber passed it; null until then. The final text belongs to both. */
export type TextNow = {
  bill: string
  branch: "House" | "Senate" | null
  posted: string | null
  passed: string | null
}

/** Where a carrier stands. */
export type CarrierNow = {
  ending: Ending
  /** Its versions, then the final text, where there is one. */
  texts: TextNow[]
  /** The day a conference committee got it, for one that isn't decided. */
  conference: string | null
}

/** Reads where a carrier stands from its texts' records. */
export function readCarrier(
  { versions, final }: Carrier,
  records: ReadonlyMap<string, BillRecord>,
  over: boolean,
  tooLate = over
): CarrierNow {
  const own = [
    ...(final ? [final.bill] : []),
    ...versions.map(({ bill }) => bill)
  ]
  const recordsOf = (ids: readonly string[]) =>
    ids.flatMap(id => {
      const record = records.get(id)
      return record ? [[id, record] as const] : []
    })
  // A chamber passes its text as an amendment to the other's, on whose record
  // it is then written.
  const firstDay = (is: (action: string, branch?: string) => boolean) =>
    recordsOf(versions.map(({ bill }) => bill))
      .flatMap(([, record]) =>
        record.actions.flatMap((action, i) =>
          is(action, record.branches?.[i]?.trim()) ? [dayOf(record, i)] : []
        )
      )
      .filter((day): day is string => day !== null)
      .sort()[0] ?? null
  const passed = (branch: string) =>
    firstDay((action, by) => by === branch && ENGROSSED.test(action))
  const posted = (bill: string) => {
    const record = records.get(bill)
    return record ? dayOf(record, 0) : null
  }
  const ending = endingOf(
    // Its own numbers first: what they lead to can lead further.
    [
      ...recordsOf(own),
      ...Array.from(records).filter(([id]) => !own.includes(id))
    ],
    over,
    tooLate
  )
  return {
    ending,
    conference:
      ending.how === "undecided" && !final
        ? firstDay(action => CONFERENCE.test(action))
        : null,
    texts: [
      ...versions.map(({ bill, branch }) => ({
        bill,
        branch,
        posted: posted(bill),
        passed: passed(branch)
      })),
      ...(final
        ? [
            {
              bill: final.bill,
              branch: null,
              posted: posted(final.bill),
              passed: null
            }
          ]
        : [])
    ]
  }
}
