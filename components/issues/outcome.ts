import { ISSUE_OUTCOMES } from "functions/src/shared"
import { groupWords, stageWords } from "../bill/statusWords"

/**
 * Where a bill stands, read from the wording of its latest action in the
 * legislature's history of it. Only wordings whose meaning is settled are
 * read; anything else has no outcome and the page shows the action alone.
 *
 * - advanced: a committee reported the bill favorably or recommended it
 *   ought to pass.
 * - continued: the bill was folded into another bill, or replaced by a new
 *   draft under another number, which carries on.
 * - pending: nothing after the bill's referral or hearing but a scheduled
 *   hearing or an extended reporting date.
 * - study: the bill was placed in a study order.
 * - adverse: a committee reported the bill adversely or recommended it
 *   ought not to pass.
 */
export const OUTCOMES = [
  "advanced",
  "continued",
  "pending",
  "study",
  "adverse"
] as const
export type Outcome = (typeof OUTCOMES)[number]

/** The words for an outcome, from the one set every page uses, as a
 * translation key. A bill with no committee decision is named as the lists
 * name its group: "No decision yet", and "Never decided" once its session
 * is over. */
export const outcomeWords = (outcome: Outcome, over = false) =>
  outcome === "pending"
    ? groupWords("waiting", over)
    : stageWords(ISSUE_OUTCOMES[outcome])

export type ActionReading = {
  outcome: Outcome | null
  /** The bill a continued bill carries on in, such as S3116. */
  continuedIn: string | null
}

const billAfter = (action: string, word: RegExp) =>
  new RegExp(`${word.source}\\s+([HS]\\d+)\\b`, "i").exec(action)?.[1] ?? null

export function readAction(action: string): ActionReading {
  const none = { outcome: null, continuedIn: null }
  // A study order is named in an "Accompanied…" action, so it is read first.
  if (/study order/i.test(action)) return { ...none, outcome: "study" }
  if (/ought not to pass|reported adversely/i.test(action))
    return { ...none, outcome: "adverse" }
  if (/reported favorably|ought to pass/i.test(action))
    return { ...none, outcome: "advanced" }
  if (/^accompanied\b|new draft substituted/i.test(action))
    return {
      outcome: "continued",
      continuedIn:
        billAfter(action, /\bsee/) ?? billAfter(action, /^accompanied/)
    }
  if (
    /^hearing (re)?scheduled|^reporting date extended|^referred to the committee|^(house|senate) concurred/i.test(
      action
    )
  )
    return { ...none, outcome: "pending" }
  return none
}

/** How far along an outcome is, for putting the bills that moved first:
 * moved, then undecided or unread, then set aside. */
export const progressRank = (outcome: Outcome | null) =>
  outcome === "advanced" || outcome === "continued"
    ? 0
    : outcome === "study" || outcome === "adverse"
    ? 2
    : 1
