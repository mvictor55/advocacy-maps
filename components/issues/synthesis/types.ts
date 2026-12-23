/**
 * A synthesis of the testimony on a thread, after the seven-layer method
 * worked out on MEPLE's LD 676: who took which side, where they came from,
 * organized efforts, arguments by how many made them, common ground and
 * cruxes, claims checked against official sources, and what happened next.
 *
 * On MAPLE the first source is a hearing's transcript, so a sentence cites
 * moments in the hearing's recording where a letter-based record cites
 * letters. Every sentence carries its moments; a sentence with none does
 * not belong in a record. A record says what was read and what was not, who
 * or what wrote it and when, and whether a person has signed it off.
 */

/** A moment in the hearing's first video, in seconds from its start. */
export type Moment = number

export type Cited = { text: string; at: Moment[] }

export type SynthesisRecord = {
  version: 2
  /** What wrote it. */
  model: string
  /** The day it was written, "2026-12-23". */
  generatedAt: string
  /** Who checked it and when; null until a person has. */
  signedOff: { by: string; at: string } | null
  coverage: {
    /** What was read, and what was not: the limits of every count below. */
    read: string
    notRead: string
    speakers: number
    support: number
    oppose: number
    neutral: number
    unclear: number
    /** How each side was known: said by the speaker, or read from what
     * they said. */
    stated: number
    inferred: number
  }
  /** At most three lines: the split with counts, the main divide, the open
   * question. */
  overview: string[]
  /** Who spoke, by kind, and where from. */
  speakers: { kind: string; count: number }[]
  places: Cited
  /** Organized efforts: who came as a group. */
  organized: Cited
  /** Claims, the most widely made first, each with how many of the speakers
   * read made it. */
  arguments: (Cited & { speakers: number })[]
  alsoRaised: Cited[]
  commonGround: Cited[]
  /** Open questions, each side's view, and what would settle it. A crux is
   * never decided here. */
  cruxes: { question: string; views: Cited[]; wouldSettle: string }[]
  /** Claims checked against official sources only. */
  claims: (Cited & {
    status: "accurate" | "partly" | "not checked" | "disputed"
    note: string
  })[]
}
