import { BILL_GROUPS, ISSUE_STAGES } from "functions/src/shared"
import {
  wentToConferenceWords,
  stageWords,
  waitingWords
} from "../bill/statusWords"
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
 * - aside: sent to study, a committee recommended against it, or it was
 *   placed on file.
 */
export const STANDINGS = BILL_GROUPS
export type Standing = (typeof STANDINGS)[number]

/** How a proposal was set aside, where it was. */
export const ENDS = ["study", "adverse", "onFile"] as const
export type End = (typeof ENDS)[number]

/** A bill placed on file is done for the session, as its own page says. */
const ON_FILE = /^placed on file/i

const rank = (stage: Stage) => STAGES.indexOf(stage)

/** How a bill's latest action set it aside, or null where it did not. */
export const endIn = (latestAction: string | null | undefined): End | null => {
  const action = (latestAction ?? "").trim()
  const { outcome } = readAction(action)
  if (outcome === "study" || outcome === "adverse") return outcome
  return ON_FILE.test(action) ? "onFile" : null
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

/** What names a proposal's standing: how it was set aside, or the step it
 * reached. */
export const statusKey = (stage: Stage, end: End | null): Stage | End =>
  end && standingOf(stage, end) === "aside" ? end : stage

/**
 * The words for a proposal's standing, from the one set every page uses
 * (components/bill/statusWords.ts), as a translation key. A step a proposal
 * is still waiting at says what it is waiting for, and has words of its own
 * once the page's session is over. These pages read that a conference
 * committee was named and not whether it has reported since (stage.ts), so
 * they say a proposal went to one, which stays true.
 */
export const statusWords = (stage: Stage, end: End | null, over: boolean) => {
  const key = statusKey(stage, end)
  if (key === "study" || key === "adverse" || key === "onFile")
    return stageWords(key)
  if (key === "filed" || key === "hearing")
    return waitingWords(ISSUE_STAGES[key], over)
  if (key === "conference") return wentToConferenceWords
  return stageWords(ISSUE_STAGES[key])
}

/** How a thread was set aside: by the latest action on the bill that carries
 * it or, where that says nothing, on every bill heard. The lists read it the
 * same way from the bills' histories (proposals.ts). */
export function endOf(thread: {
  carriedBy: EndedBill
  heard: EndedBill[]
}): End | null {
  for (const end of ENDS)
    if (
      endOfBill(thread.carriedBy) === end ||
      thread.heard.every(bill => endOfBill(bill) === end)
    )
      return end
  return null
}

/** A bill with what its latest action says of it (outcome.ts), and the
 * action itself where the page has it. */
type EndedBill = {
  outcome: Outcome | null
  latestAction?: { action: string } | null
}

const endOfBill = ({ outcome, latestAction }: EndedBill): End | null =>
  outcome === "study" || outcome === "adverse"
    ? outcome
    : endIn(latestAction?.action)
