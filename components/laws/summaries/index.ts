/** A line of a law's summary, and the sections of the act it is from; null
 * for an act of one section. */
export type CitedLine = { text: string; sections: string | null }

/** What a law does, in lines that each cite the act. */
export type LawSummary = {
  does: CitedLine[]
  /** The days the act itself sets: when a part begins, ends or is due. */
  dates: (CitedLine & { when: string })[]
  /** When the act as a whole takes effect, where it sets no day for that:
   * "signed" if the Legislature gave it an emergency preamble, and "ninety"
   * for 90 days after signing, the usual rule, if it did not. Left out where
   * the act names the day itself, which is then in `dates`. */
  starts?: "signed" | "ninety"
  /** The day a person checked it against the act; none where nobody has. */
  checked?: string
}

/** Summaries by law, "2026-113". */
export type LawSummaries = Record<string, LawSummary>

const FILES: Record<number, () => Promise<{ summaries: LawSummaries }>> = {
  194: () => import("./194")
}

/** MAPLE's summary of a law, where it has written one. */
export const summaryOf = async (court: number, key: string) =>
  (await FILES[court]?.())?.summaries[key] ?? null
