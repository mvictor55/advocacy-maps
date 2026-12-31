/**
 * Mistakes in the Legislature's record that MAPLE puts right, each with its
 * reason. The record names one bill where it means another, and the pages would
 * otherwise join two that have nothing to do with each other.
 *
 * Keep this list short. Add a line only where the Legislature's own record or
 * the bills' texts show which bill was meant. A proposal's page shows each
 * correction made to it, with the reason and the record's own words.
 */
export type RecordCorrection = {
  /** The bill whose record has the line. */
  bill: string
  /** The line as the record has it. Bill numbers are used again each session,
   * and the line is not. */
  line: string
  /** The bill the line names, and the one it means. */
  names: string
  means: string
  /** Why, for a reader. */
  why: string
  /** Who decided, as on GitHub, and the day. */
  who: string
  on: string
}

export const RECORD_CORRECTIONS: readonly RecordCorrection[] = [
  {
    bill: "S3249",
    line: "New draft (Creem) of S3094",
    names: "S3094",
    means: "S3092",
    why: "S.3249 is Newton's bond bill, and S.3092 is the bill Newton filed for it. S.3092's own record says it was replaced by S.3249. S.3094 is a Foxborough liquor license bill, with a new draft of its own.",
    who: "mvictor55",
    on: "2026-12-31"
  }
]

const plain = (line: string) => line.trim().replace(/\s+/g, " ")

/** The correction to a line of a bill's record; none for almost every line. */
export const correctionOf = (
  bill: string,
  line: string
): RecordCorrection | undefined =>
  RECORD_CORRECTIONS.find(
    correction => correction.bill === bill && correction.line === plain(line)
  )

/** The bills a line of a bill's record names, with any it names by mistake put
 * right. */
export const corrected = (
  bill: string,
  line: string,
  refs: string[]
): string[] => {
  const correction = correctionOf(bill, line)
  return correction
    ? refs.map(ref => (ref === correction.names ? correction.means : ref))
    : refs
}
