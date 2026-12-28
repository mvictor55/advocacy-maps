import { Outcome, readAction } from "./outcome"
import { Stage, STAGES } from "./stage"

/**
 * Where a proposal stands now, in five plain groups a reader can filter by.
 *
 * It is read from the same two things the pages already show: the furthest
 * step any of the proposal's bill numbers reached (stage.ts), and what the
 * latest action on the bill that carries it says (outcome.ts). A proposal
 * that a committee reported and another committee later sent to study is set
 * aside: it got a report, but that is not where it stands.
 *
 * - law: it became law.
 * - passed: at least one chamber passed it.
 * - advanced: a committee reported it, and nothing since has set it aside.
 * - waiting: no committee decision is on record.
 * - aside: sent to study, or a committee recommended against it.
 */
export const STANDINGS = [
  "law",
  "passed",
  "advanced",
  "waiting",
  "aside"
] as const
export type Standing = (typeof STANDINGS)[number]

/** How a proposal was set aside, where it was. */
export type End = "study" | "adverse"

const rank = (stage: Stage) => STAGES.indexOf(stage)

/** How a bill's latest action set it aside, or null where it did not. */
export const endIn = (latestAction: string | null | undefined): End | null => {
  const { outcome } = readAction(latestAction ?? "")
  return outcome === "study" || outcome === "adverse" ? outcome : null
}

/**
 * `end` is how the proposal was set aside, if it was. It counts only until a
 * chamber passes the proposal: a companion bill left in study does not undo
 * a vote on the one that carries it.
 */
export function standingOf(stage: Stage, end: End | null): Standing {
  if (stage === "law") return "law"
  if (rank(stage) >= rank("passedOne")) return "passed"
  if (end) return "aside"
  return stage === "reported" ? "advanced" : "waiting"
}

/** The words for a proposal's standing: how it was set aside, or the step it
 * reached. A key under "hearing.status" in issues.json. */
export const statusKey = (stage: Stage, end: End | null): Stage | End =>
  end && standingOf(stage, end) === "aside" ? end : stage

/** The same for a page's session: a step a proposal was still waiting at
 * when the session ended has words of its own. */
export const statusWords = (stage: Stage, end: End | null, over: boolean) => {
  const key = statusKey(stage, end)
  return over && (key === "filed" || key === "hearing")
    ? `hearing.status_over.${key}`
    : `hearing.status.${key}`
}

/** How a thread was set aside: by the latest action on the bill that carries
 * it or, where that says nothing, on every bill heard. The lists read it the
 * same way from the bills' histories (proposals.ts). */
export function endOf(thread: {
  carriedBy: { outcome: Outcome | null }
  heard: { outcome: Outcome | null }[]
}): End | null {
  for (const end of ["study", "adverse"] as const)
    if (
      thread.carriedBy.outcome === end ||
      thread.heard.every(bill => bill.outcome === end)
    )
      return end
  return null
}
