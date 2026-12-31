import {
  approvedByVoters,
  readVersions,
  ThreadBill
} from "../../functions/src/shared"
import { petitionOf } from "./petition"
import { STAGES, Stage, stageOf } from "./stage"

/**
 * How far the bills heard got: of the bills on a set of agendas, how many
 * reached at least each step of the process.
 *
 * A bill counts for a step where it or a bill it went into reached it
 * (readVersions), since a proposal moves on under new numbers: a bill folded
 * into a committee's redraft that became law counts as law. What another bill
 * with the same text did counts for that one alone. The
 * steps are read as stage.ts reads them, from settled wordings only, so a
 * bill can be further along than counted, never less far.
 *
 * An initiative petition the voters approved is law without a committee
 * having advanced it or a chamber having passed it, so it is counted for no
 * step in between.
 */
export type Progress = {
  /** The bills heard: every bill here was on a hearing's agenda. */
  heard: number
  /** A committee reported it favorably, or a redraft in its place. */
  reported: number
  /** At least one chamber passed it to be engrossed. */
  passedOne: number
  /** Both chambers did; it may then have gone to a conference committee. */
  passedBoth: number
  law: number
  /** Sent to a study order and still there: a way a bill ends, not a step, so
   * it is counted beside the steps. */
  study: number
}

const rank = (stage: Stage) => STAGES.indexOf(stage)

/**
 * Counts progress for any set of heard bills among the bills at hand. Each
 * bill's stage is read once, so the reader can be asked issue by issue.
 */
export function progressReader(bills: Map<string, ThreadBill>) {
  const history = (id: string) => {
    const bill = bills.get(id)
    return (bill?.actions ?? []).map((action, i) => ({
      action,
      branch: bill?.branches?.[i] ?? ""
    }))
  }
  const { statusOf, billsAfter } = readVersions(bills)
  /** How far the Legislature took a bill, and whether the voters made it
   * law. */
  type Read = { stage: Stage; byVoters: boolean }
  const known = new Map<string, Read>()
  const readBill = (id: string): Read => {
    const before = known.get(id)
    if (before) return before
    const byVoters = petitionOf(bills.get(id))?.standing === "approved"
    const read = {
      stage: stageOf(
        [id, ...billsAfter([id])].map(bill =>
          history(bill).filter(h => !byVoters || !approvedByVoters(h.action))
        )
      ),
      byVoters
    }
    known.set(id, read)
    return read
  }
  return (heard: string[]): Progress => {
    const reached = (step: Stage) =>
      heard
        .map(readBill)
        .filter(
          ({ stage, byVoters }) =>
            rank(stage) >= rank(step) || (step === "law" && byVoters)
        ).length
    return {
      heard: heard.length,
      reported: reached("reported"),
      passedOne: reached("passedOne"),
      passedBoth: reached("passedBoth"),
      law: reached("law"),
      study: heard.filter(id => statusOf(id).end === "study").length
    }
  }
}
