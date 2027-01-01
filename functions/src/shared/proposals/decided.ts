import type { Apart } from "./saved"

/**
 * What a person decided about two bills with nearly the same text, in a session
 * whose proposals the daily job works out (functions/src/proposals). The
 * 2025-2026 session's are in 194/apart.txt.
 *
 * AI looks at every two bills the text puts in one proposal
 * (llm/same_proposal.py). It takes one out where they are about different
 * subjects. Where it can't tell whether they are, it is unsure and leaves both
 * in. `yarn review-lists` writes a spreadsheet of those. An answer goes here: `same: false` keeps the two
 * apart, and `same: true` keeps them together, whatever AI said.
 */
export type Decided = {
  court: number
  bills: readonly [string, string]
  same: boolean
  /** The name of the person who decided. */
  who: string
  /** The day, as 2027-01-31. */
  on: string
  why: string
}

export const DECIDED: readonly Decided[] = []

/** AI's answer about two bills, as llm/same_proposal.py stores it. */
export type Check = {
  bills: readonly [string, string]
  answer: "same" | "different" | "unsure"
  why: string
  on: string
}

const key = (bills: readonly string[]) => [...bills].sort().join(" ")

/** The pairs of a session told apart: by a person, and by AI where no person
 * said otherwise. */
export function apartOf(
  court: number,
  checks: readonly Check[],
  decided: readonly Decided[] = DECIDED
): Apart[] {
  const own = decided.filter(each => each.court === court)
  const settled = new Set(own.map(({ bills }) => key(bills)))
  return [
    ...own
      .filter(({ same }) => !same)
      .map(({ bills, who, on, why }) => ({
        bills,
        by: "person" as const,
        checked: true,
        who,
        on,
        why
      })),
    ...checks
      .filter(
        ({ bills, answer }) =>
          answer === "different" && !settled.has(key(bills))
      )
      .map(({ bills, on, why }) => ({
        bills,
        by: "ai" as const,
        checked: false,
        who: null,
        on,
        why
      }))
  ]
}
