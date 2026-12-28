import { ISSUE_OUTCOMES, Outcome } from "../../functions/src/shared"
import { groupWords, stageWords } from "../bill/statusWords"

// The readings are shared with the server, which tells people who testified
// on a bill what a committee did with it (functions/src/notifications).
export {
  latestEntry,
  OUTCOMES,
  plainAction,
  progressRank,
  readAction
} from "../../functions/src/shared"
export type { ActionReading, Outcome } from "../../functions/src/shared"

/** The words for an outcome, from the one set every page uses, as a
 * translation key. A bill with no committee decision is named as the lists
 * name its group: "No decision yet", and "Never decided" once its session
 * is over. */
export const outcomeWords = (outcome: Outcome, over = false) =>
  outcome === "pending"
    ? groupWords("waiting", over)
    : stageWords(ISSUE_OUTCOMES[outcome])
