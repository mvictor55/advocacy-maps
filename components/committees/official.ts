import type { Kind } from "./load"

/** The Legislature's own pages that a committee's page links to. */

/** A hearing's notice, with its agenda and how to take part. */
export const noticeUrl = (hearingId: number) =>
  `https://malegislature.gov/Events/Hearings/Detail/${hearingId}`

/** The Legislature's description of a committee. */
export const aboutUrl = (court: number, code: string) =>
  `https://malegislature.gov/Committees/Detail/${code}/${court}/About`

export const committeesUrl = "https://malegislature.gov/Committees"

const rules = (which: string) => `https://malegislature.gov/Laws/Rules/${which}`

/** The rules the page states, each with where it can be read. The words for
 * each are in committees.json, under "rules". */
export const RULES = {
  /** A joint committee holds a public hearing on every matter it is sent. */
  joint_1B: rules("Joint"),
  /** What a joint committee's notice of a hearing says. */
  joint_1D: rules("Joint"),
  /** The House committee on Rules hears members of the House alone. */
  house_7B: rules("House"),
  /** What a House committee's notice says. */
  house_17A: rules("House"),
  /** What a Senate committee's notice says. */
  senate_12: rules("Senate")
} as const
export type Rule = keyof typeof RULES

/** The rule on what a committee's notice of a hearing says. */
export const NOTICE_RULE: Record<Kind, Rule> = {
  Joint: "joint_1D",
  House: "house_17A",
  Senate: "senate_12"
}

/** House committees that the rule on notices leaves out (House Rules 7A and
 * 7B): Steering, Policy and Scheduling, and Rules. */
const WITHOUT_NOTICES: ReadonlySet<string> = new Set(["H52", "H33"])
export const givesNotice = (code: string) => !WITHOUT_NOTICES.has(code)

/** The House committee on Rules "shall accept testimony only from the
 * members of the House" (House Rule 7B). */
export const HEARS_MEMBERS_ONLY = "H33"

/** Committees whose description here draws on the rules of their chamber as
 * well as on the Legislature's description of them. */
const FROM_RULES: ReadonlySet<string> = new Set([
  "H33", // House Rules 7B and 7C
  "H34", // House Rules 27 and 33
  "H36", // House Rule 22
  "H52", // House Rule 7A
  "J24", // Joint Rule 1E
  "J32", // Joint Rule 1F
  "S29", // Senate Rules 26 and 27
  "S30", // Senate Rules 27 and 27A
  "S31" // Senate Rule 33
])
export const drawsOnRules = (code: string) => FROM_RULES.has(code)
