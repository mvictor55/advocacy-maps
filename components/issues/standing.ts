import {
  BILL_GROUPS,
  ISSUE_STAGES,
  Petition,
  PETITION_STANDINGS,
  PETITION_STATES,
  PetitionStanding,
  SET_ASIDE,
  SetAside
} from "functions/src/shared"
import {
  wentToConferenceWords,
  stageWords,
  waitingWords
} from "../bill/statusWords"
import { Stage, STAGES } from "./stage"

/**
 * Where a proposal stands now, in plain groups a reader can filter by.
 *
 * It is read from every bill number the proposal has
 * (functions/src/shared/stands.ts): the furthest step any number that is not
 * set aside reached, and whether all of them are. A proposal that a committee
 * reported and another committee later sent to study is set aside: it got a
 * report, but that is not where it stands. One whose House bill went to study
 * while its Senate bill goes on is not.
 *
 * - law: it became law.
 * - passed: at least one chamber passed it.
 * - advanced: a committee reported it, and nothing since has set it aside.
 * - waiting: no committee decision is on record.
 * - petition: an initiative petition the Legislature is done with, which the
 *   voters are still to decide or whose result MAPLE does not have. It is not
 *   waiting on a committee, and neither law nor set aside as far as the
 *   record says.
 * - aside: every number it has was sent to study, recommended against by a
 *   committee or placed on file. For a petition: voters rejected it, or it did not go on
 *   the ballot.
 */
export const STANDINGS = BILL_GROUPS
export type Standing = (typeof STANDINGS)[number]

/** How a proposal was set aside, where it was. */
export const ENDS = SET_ASIDE
/** Or, for an initiative petition, where it stands with the voters. That is
 * read in place of its bill's last line: "Placed on file" does not end a
 * petition (functions/src/shared/initiativePetition.ts). */
export type End = SetAside | PetitionStanding

/** Whether a proposal is an initiative petition, by its end. */
export const isPetition = (end: Stage | End | null): end is PetitionStanding =>
  (PETITION_STANDINGS as readonly (Stage | End | null)[]).includes(end)

const rank = (stage: Stage) => STAGES.indexOf(stage)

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

/** `end` is how the proposal was set aside: none where any number of it is
 * not, so it holds whatever step the proposal had reached. */
export function standingOf(stage: Stage, end: End | null): Standing {
  if (stage === "law") return "law"
  if (end === "rejected" || end === "notOnBallot") return "aside"
  if (end === "toVoters" || end === "noResult") return "petition"
  if (end && !isPetition(end)) return "aside"
  if (rank(stage) >= rank("passedOne")) return "passed"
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

/** How a thread was set aside, where it was, or where a petition stands. */
export const endOf = (thread: {
  end: SetAside | null
  petition?: Petition | null
}): End | null => thread.petition?.standing ?? thread.end
