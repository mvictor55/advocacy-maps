import { approvedByVoters } from "./initiativePetition"

/**
 * How far a thread got, read from the wording of the legislature's actions
 * on its bills. A thread is as far along as its furthest bill. Only wordings
 * whose meaning is settled are read, so a thread can be further along than
 * the page says, never less far.
 *
 * - filed: the bills were filed and sent to a committee.
 * - hearing: the committee heard them.
 * - reported: a committee reported one favorably, recommended it ought to
 *   pass, or reported a new draft in its place.
 * - passedOne / passedBoth: the House, the Senate or both passed one to be
 *   engrossed.
 * - conference: a committee of conference was appointed.
 * - toGovernor: both chambers enacted one, and it went to the Governor.
 * - law: the Governor signed one, the voters approved one, or it became a
 *   chapter of the Acts.
 */
export const STAGES = [
  "filed",
  "hearing",
  "reported",
  "passedOne",
  "passedBoth",
  "conference",
  "toGovernor",
  "law"
] as const
export type Stage = (typeof STAGES)[number]

/** An action and the branch that took it ("House", "Senate", "Joint"). */
export type StageAction = { branch: string; action: string }

export const REPORTED =
  /reported favorably|ought to pass|^reported from the committee|accompanied a new draft|new draft substituted/i
export const ENGROSSED = /passed to be engrossed/i
export const CONFERENCE = /committee of conference appointed/i
export const TO_GOVERNOR = /laid before the governor/i
const LAW = /signed by the governor|chapter \d+ of the (?:acts|resolves)/i
export const becameLaw = (action: string) =>
  LAW.test(action) || approvedByVoters(action)

/**
 * The furthest stage any of a thread's bills reached. `heard` is whether the
 * hearing the thread comes from has been held.
 */
export function stageOf(histories: StageAction[][], heard = true): Stage {
  const actions = histories.flat()
  const some = (pattern: RegExp) => actions.some(a => pattern.test(a.action))
  if (actions.some(a => becameLaw(a.action))) return "law"
  if (some(TO_GOVERNOR)) return "toGovernor"
  if (some(CONFERENCE)) return "conference"
  const chambers = new Set(
    actions
      .filter(a => ENGROSSED.test(a.action))
      .map(a => a.branch.trim().toLowerCase())
      .filter(branch => branch === "house" || branch === "senate")
  )
  if (chambers.size === 2) return "passedBoth"
  if (chambers.size === 1) return "passedOne"
  if (some(REPORTED)) return "reported"
  return heard ? "hearing" : "filed"
}
