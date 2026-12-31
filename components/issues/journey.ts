import { isRollCall, parseRollCallLine } from "../bill/rollCalls"
import { oneLineActionText } from "../bill/v2/actionText"
import { becameLaw, CONFERENCE, ENGROSSED, REPORTED } from "./stage"
import {
  corrected,
  lineageRefs,
  studyOrderRefs
} from "../../functions/src/shared"

/**
 * A thread's record in date order: the actions on any of its bill numbers
 * that moved the proposal on or ended it, each in the legislature's words.
 *
 * A bill's own history runs to dozens of lines (every amendment offered,
 * every reading), and a thread has several bills. The journey keeps the
 * lines a reader follows a proposal by: a committee's report, a move to
 * another bill number, a chamber's vote, a conference committee and its
 * report, the Governor sending it back or signing it, a study order. What
 * kind a line is comes from its wording, read as stage.ts and threads.ts
 * read it; a line of no kind is left to the bill's own page.
 *
 * The wordings for a final vote, a conference report, the Governor's return
 * and a bill placed on file are the ones the bill page's status reader
 * settled against the session's records (components/bill/whereItStands.ts
 * on the bill-page-v2-status branch).
 */

/** A line of a bill's history. */
export type DatedAction = {
  date: string | null
  branch: string
  action: string
}

export const JOURNEY_KINDS = [
  "hearing",
  "reported",
  "moved",
  "passed",
  "enacted",
  "conference",
  "conferenceReport",
  "sentBack",
  "law",
  "study",
  "adverse",
  "onFile",
  "notEnacted"
] as const
export type JourneyKind = (typeof JOURNEY_KINDS)[number]

export type JourneyStep = {
  /** The day, "2026-06-18"; null where the record gives none. */
  date: string | null
  kind: JourneyKind
  /** The bills whose records have the action, in the thread's order. */
  bills: string[]
  /** The chamber that acted, where the record names one of the two. */
  branch: "House" | "Senate" | null
  /** The lines as recorded, most often one; none for the hearing, which is
   * the page's own. */
  actions: string[]
  /** The roll call the line cites, as it gives the tally. */
  tally: { yeas: number; nays: number } | null
  /** For a move: the other bills its line names. For a step to study: the
   * study order. Empty otherwise. */
  names: string[]
  /** For a hearing, the Legislature's number for it. */
  hearing?: number
}

/** A hearing, the day it was held and the bills of the journey it heard. */
export type HearingHeld = { id: number; date: string | null; heard: string[] }

/** A chamber's last vote on a bill, after both passed it to be engrossed. */
const ENACTED = /^(?:re-)?enacted|^again enacted|^resolve passed/i
const CONFERENCE_REPORT = /conference report accepted/i
/** With a veto, or with an amendment the Governor recommends. */
const SENT_BACK = /governor returned to the (?:house|senate) with/i
const ON_FILE = /^placed on file/i
const STUDY = /study order/i
const ADVERSE = /ought not to pass|reported adversely/i

const chamber = (branch: string) => {
  const name = branch.trim().toLowerCase()
  return name === "house" ? "House" : name === "senate" ? "Senate" : null
}

/** The kind of step a line is, if it is one. A vote is read before a move:
 * a bill "amended by substitution of a new text and passed to be engrossed"
 * is a chamber passing it. An initiative petition placed on file is one the
 * Legislature did not enact, which can still go to the voters. */
export function kindOf(
  action: string,
  branch: string,
  petition = false
): JourneyKind | null {
  const text = oneLineActionText(action)
  if (becameLaw(text)) return "law"
  if (SENT_BACK.test(text)) return "sentBack"
  if (CONFERENCE_REPORT.test(text)) return "conferenceReport"
  if (CONFERENCE.test(text)) return "conference"
  if (ENACTED.test(text)) return "enacted"
  if (ENGROSSED.test(text) && chamber(branch)) return "passed"
  if (STUDY.test(text)) return "study"
  if (lineageRefs(text).length > 0) return "moved"
  if (ADVERSE.test(text)) return "adverse"
  if (ON_FILE.test(text)) return petition ? "notEnacted" : "onFile"
  if (REPORTED.test(text)) return "reported"
  return null
}

const day = (date: string | null) =>
  /^\d{4}-\d{2}-\d{2}/.exec(date ?? "")?.[0] ?? null

const pair = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)

/**
 * The journey of a thread's bills. `bills` are the thread's, in its order,
 * each with its history as recorded and whether it is an initiative petition;
 * `hearings` are those held on any of them.
 *
 * Each step is told once, however many lines record it:
 *
 * - Bills that took the same action on the same day share a step.
 * - A move that two bills' records both tell ("see S3116" on one, "new draft
 *   for S867" on the other) is the first line's; the later adds nothing.
 * - A committee's report is often two lines of a bill's record, "Reported from
 *   the committee on ..." and "Bill reported favorably by committee and
 *   referred to ...", on one day or a few days apart.
 * - A bill sent to study has a line with no date, "will accompany a study
 *   order", and then a dated one with the order. The date is the step's.
 *
 * A step made of several lines keeps them all, for the Legislature's words.
 */
export function journeyOf(
  bills: { id: string; history: DatedAction[]; petition?: boolean }[],
  hearings: HearingHeld[]
): JourneyStep[] {
  type Found = Omit<JourneyStep, "actions"> & {
    action: string | null
    order: number
  }
  const found: Found[] = []
  for (const { id, date, heard } of hearings)
    found.push({
      date: day(date),
      kind: "hearing",
      hearing: id,
      bills: [...heard],
      branch: null,
      action: null,
      tally: null,
      names: [],
      order: -1
    })

  const told = new Set<string>()
  let order = 0
  for (const bill of bills) {
    for (const line of bill.history) {
      const kind = kindOf(line.action, line.branch, bill.petition)
      if (!kind) continue
      const text = oneLineActionText(line.action)
      const names = (
        kind === "moved"
          ? corrected(bill.id, text, lineageRefs(text))
          : kind === "study"
          ? studyOrderRefs(text)
          : []
      ).filter(ref => ref !== bill.id)
      if (kind === "moved") {
        const pairs = names.map(ref => pair(bill.id, ref))
        if (pairs.length === 0 || pairs.every(p => told.has(p))) continue
        pairs.forEach(p => told.add(p))
      }
      const cited = parseRollCallLine(text, 0, line.date, line.branch)
      found.push({
        date: day(line.date),
        kind,
        bills: [bill.id],
        branch: chamber(line.branch),
        action: text,
        tally:
          cited && isRollCall(cited) && !cited.quorum
            ? { yeas: cited.yeas, nays: cited.nays }
            : null,
        names,
        order: order++
      })
    }
  }

  // By day, undated lines last; within a day, the order the bills and their
  // histories have them, the hearing first.
  found.sort(
    (a, b) =>
      (a.date ?? "9999").localeCompare(b.date ?? "9999") || a.order - b.order
  )

  const steps: JourneyStep[] = []
  for (const { order: _, action, ...step } of found) {
    const same = steps.find(s => action !== null && isSame(s, step, action))
    if (!same) {
      steps.push({ ...step, actions: action === null ? [] : [action] })
      continue
    }
    if (!same.bills.includes(step.bills[0])) same.bills.push(step.bills[0])
    if (!same.actions.includes(action!)) same.actions.push(action!)
    same.tally ??= step.tally
    same.names.push(...step.names.filter(name => !same.names.includes(name)))
  }
  return steps
}

/** The first line of a committee's report, and the one that says where the
 * bill went, which can be entered some days later. */
const REPORT_BEGINS = /^reported from the committee on/i
const REPORT_GOES_ON = /^bill reported favorably by committee/i
const DAYS_TO_GO_ON = 5

const daysBetween = (a: string, b: string) =>
  (Date.parse(b) - Date.parse(a)) / 86_400_000

/** Whether a line records a step already found. The lines come by day, those
 * without one last. */
function isSame(
  step: JourneyStep,
  line: Omit<JourneyStep, "actions">,
  action: string
): boolean {
  if (step.kind !== line.kind || step.branch !== line.branch) return false
  if (line.date === step.date && step.actions.includes(action)) return true
  if (!step.bills.includes(line.bills[0])) return false
  switch (line.kind) {
    case "moved":
      return false
    case "study":
      return line.date === null || line.date === step.date
    case "reported":
      return (
        line.date === step.date ||
        (step.date !== null &&
          line.date !== null &&
          daysBetween(step.date, line.date) <= DAYS_TO_GO_ON &&
          step.actions.every(said => REPORT_BEGINS.test(said)) &&
          REPORT_GOES_ON.test(action))
      )
    default:
      return line.date === step.date
  }
}
