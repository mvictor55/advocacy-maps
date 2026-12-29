import { becameLaw, TO_GOVERNOR } from "../stage"
import type { BiggerBill, BiggerMatch, InFinal, MatchPlace } from "./types"

/**
 * What became of a bigger bill, and of a proposal in it. The first is read
 * from the Legislature's record; the second from the comparison with the text
 * that was sent to the Governor. Until there is one, neither is decided.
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

/** What the ending is read from: a bill's record, latest action last. */
export type BillRecord = { actions: string[]; lastDate?: string }

const ACT = /chapter \d+ of the (?:acts|resolves) of \d{4}/i
const VETOED = /\bvetoed\b|governor returned to the (?:house|senate)/i
/** The Governor has ten days to sign a bill, also one sent up as the session
 * ends; two more are for the record to say so. */
export const DAYS_TO_SIGN = 12
const IN_PART = /\bsigned \(?in part\)?/i

/** The ending in the records of a bigger bill's versions, its final text and
 * whatever numbers those lead on to. `over` is whether the session is, and
 * `tooLate` whether the Governor's days to sign are over too: until then, a
 * bill sent up before the session ended can still become law. */
export function endingOf(
  records: Iterable<[string, BillRecord]>,
  over: boolean,
  tooLate = over
): Ending {
  let sentUp = false
  for (const [bill, { actions, lastDate }] of records) {
    sentUp ||=
      actions.some(action => TO_GOVERNOR.test(action)) &&
      !actions.some(action => VETOED.test(action))
    const signed = actions.find(becameLaw)
    if (signed)
      return {
        how: IN_PART.test(signed) ? "inPart" : "law",
        bill,
        act: ACT.exec(signed)?.[0] ?? null,
        date: lastDate?.slice(0, 10) ?? null
      }
  }
  return { how: tooLate || (over && !sentUp) ? "died" : "undecided" }
}

/** What a proposal came to in the final text: there word for word, there with
 * changes or in part, or left out; null until it has been compared. */
export function resultOf(places: MatchPlace[]): InFinal["result"] | null {
  if (places.length === 0 || places.some(place => !place.final)) return null
  // A section can be like one in each version, of which one was kept.
  const bySection = new Map<string, Set<InFinal["result"]>>()
  for (const { bill, section, final } of places) {
    const key = `${bill} ${section}`
    bySection.set(key, (bySection.get(key) ?? new Set()).add(final!.result))
  }
  const best = [...bySection.values()].map(results =>
    results.has("same")
      ? "same"
      : results.has("changed")
      ? "changed"
      : "leftOut"
  )
  return best.every(result => result === best[0]) ? best[0] : "changed"
}

/** A bigger bill's matches as readers may see them: those a person has
 * confirmed and, where asked for, those nobody has checked. One a person
 * found wrong is never among them. */
export function matchesToShow(
  { matches, versions }: Pick<BiggerBill, "matches" | "versions">,
  unchecked: boolean
): BiggerMatch[] {
  return matches.flatMap(match => {
    const places = match.places.filter(({ checked }) =>
      checked ? checked.holds : unchecked
    )
    if (places.length === 0) return []
    const inBigger = { ...match.inBigger }
    for (const { branch, bill } of versions)
      if (!places.some(place => place.version === bill)) delete inBigger[branch]
    return [{ ...match, inBigger, places }]
  })
}

/** Whether a person has confirmed every place of a match that is shown. */
export const isConfirmed = ({ places }: Pick<BiggerMatch, "places">) =>
  places.every(({ checked }) => checked?.holds)
