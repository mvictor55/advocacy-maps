import {
  BILL_GROUPS,
  ISSUE_STAGES,
  Petition,
  PETITION_STANDINGS,
  PETITION_STATES,
  PetitionStanding
} from "functions/src/shared"
import {
  wentToConferenceWords,
  stageWords,
  waitingWords
} from "../bill/statusWords"
import { Outcome, readAction } from "./outcome"
import { Stage, STAGES } from "./stage"

/**
 * Where a proposal stands now, in plain groups a reader can filter by.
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
 * - petition: an initiative petition the Legislature is done with, which the
 *   voters are still to decide or whose result MAPLE does not have. It is not
 *   waiting on a committee, and neither law nor set aside as far as the
 *   record says.
 * - aside: sent to study, a committee recommended against it, or it was
 *   placed on file. For a petition: voters rejected it, or it did not go on
 *   the ballot.
 */
export const STANDINGS = BILL_GROUPS
export type Standing = (typeof STANDINGS)[number]

/** How a proposal was set aside, where it was. */
export const ENDS = ["study", "adverse", "onFile"] as const
/** Or, for an initiative petition, where it stands with the voters. That is
 * read in place of its bill's last line: "Placed on file" does not end a
 * petition (functions/src/shared/initiativePetition.ts). */
export type End = (typeof ENDS)[number] | PetitionStanding

/** Whether a proposal is an initiative petition, by its end. */
export const isPetition = (end: Stage | End | null): end is PetitionStanding =>
  (PETITION_STANDINGS as readonly (Stage | End | null)[]).includes(end)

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

/** A proposal's stage and end, as an initiative petition's are where the bill
 * that carries it is one. */
export const asPetition = (
  petition: Petition | null,
  stage: Stage,
  end: End | null
): { stage: Stage; end: End | null } =>
  petition
    ? {
        stage: petition.standing === "approved" ? "law" : stage,
        end: petition.standing
      }
    : { stage, end }

/**
 * `end` is how the proposal was set aside, if it was. It counts only until a
 * chamber passes the proposal: a companion bill left in study does not undo
 * a vote on the one that carries it.
 */
export function standingOf(stage: Stage, end: End | null): Standing {
  if (stage === "law") return "law"
  if (end === "rejected" || end === "notOnBallot") return "aside"
  if (end === "toVoters" || end === "noResult") return "petition"
  if (rank(stage) >= rank("passedOne")) return "passed"
  if (end && !isPetition(end)) return "aside"
  return stage === "reported" ? "advanced" : "waiting"
}

/** What names a proposal's standing: how it was set aside, where a petition
 * stands with the voters, or the step it reached. */
export const statusKey = (stage: Stage, end: End | null): Stage | End =>
  end && ["aside", "petition"].includes(standingOf(stage, end)) ? end : stage

/**
 * The words for a proposal's standing, from the one set every page uses
 * (components/bill/statusWords.ts), as a translation key. A step a proposal
 * is still waiting at says what it is waiting for, and has words of its own
 * once the page's session is over. A conference committee's report is a bill
 * of its own (functions/src/shared/lineage.ts), and MAPLE's copy of the bill
 * it settles can be behind, so these pages say a proposal went to one, which
 * stays true.
 */
export const statusWords = (stage: Stage, end: End | null, over: boolean) => {
  const key = statusKey(stage, end)
  if (isPetition(key)) return stageWords(PETITION_STATES[key])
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
  petition?: Petition | null
}): End | null {
  if (thread.petition) return thread.petition.standing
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
