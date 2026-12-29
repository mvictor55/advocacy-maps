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
  // A conference committee's report is a bill of its own.
  const report = /^reported (?:by )?([HS]\d+)\.?$/i.exec(action.trim())
  if (report) return { outcome: "continued", continuedIn: report[1] }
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

/** The legislature's wording of an action without the markup its hearing
 * notices carry. */
export const plainAction = (action: string) =>
  action
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()

const isHearingNotice = (action: string) => /^hearing /i.test(action)

/**
 * The entry of a bill's history to read as its latest action: the last one,
 * unless that is a hearing notice that follows a committee's decision on the
 * bill. The legislature sometimes records a change to a hearing's details
 * months after the hearing, and after the committee reported the bill. Read
 * as the latest action, the notice would hide the decision, so the decision
 * is read.
 */
export function latestEntry<T extends { Action: string }>(
  history: T[]
): T | undefined {
  const last = history[history.length - 1]
  if (!last || !isHearingNotice(last.Action)) return last
  const before = [...history].reverse().find(h => !isHearingNotice(h.Action))
  const outcome = before ? readAction(before.Action).outcome : null
  return before && outcome && outcome !== "pending" ? before : last
}

/** How far along an outcome is, for putting the bills that moved first:
 * moved, then undecided or unread, then set aside. */
export const progressRank = (outcome: Outcome | null) =>
  outcome === "advanced" || outcome === "continued"
    ? 0
    : outcome === "study" || outcome === "adverse"
    ? 2
    : 1
