import type { ThreadBill } from "./lineage"
import { becameLaw } from "./stage"

/**
 * Which bills filed under one title are one proposal, where the record never
 * says so itself.
 */

/**
 * Titles match when they differ only in letter case, spacing and the form of
 * their verbs: the House and Senate often file one bill as "An Act to
 * prevent…" and "An Act preventing…". Each word loses a closing "ing" or "e",
 * and the "to" that opens the title is dropped. Titles that differ in any
 * other word stay apart: telling those from different bills takes judgment
 * this does not have.
 */
export const filedTitleKey = (title: string) =>
  title
    .trim()
    .toLowerCase()
    .replace(/^an act\s+/, "")
    .replace(/^to\s+/, "")
    .split(/\s+/)
    .map(word => word.replace(/ing$/, "").replace(/e$/, ""))
    .join(" ")

/** The days a bill's record says it was heard. */
const hearingDays = ({ actions }: ThreadBill) =>
  actions.flatMap(
    action =>
      /^hearing (?:re)?scheduled (?:for|to) (\d+\/\d+\/\d{4})/i.exec(
        action.trim()
      )?.[1] ?? []
  )

/** A number the record gave to a bill already filed. The record says which
 * bills are its own, whatever its title. */
const isRedraft = ({ actions }: ThreadBill) =>
  actions.some(action =>
    /^(new draft|text|new text|substituted) .*\b(of|for) [HS]\.?\s?\d/i.test(
      action.trim()
    )
  )

/** Whether two bills under one title are one proposal by when they were
 * heard: together, or one of them never was. */
export function heardTogether(a: ThreadBill, b: ThreadBill) {
  if (isRedraft(a) || isRedraft(b)) return false
  const [here, there] = [hearingDays(a), hearingDays(b)]
  return (
    here.length === 0 ||
    there.length === 0 ||
    here.some(day => there.includes(day))
  )
}

/** Bills under one title that are not one proposal: their texts were read,
 * and they do different things. A pair to a line, House bill first. */
const APART = [
  // Tickets for keeping an animal cruelly; where fines on farms go.
  "An Act enhancing the issuance of citations for cruel conditions for animals",
  // The photograph on the registry; telling police and fire departments.
  "An Act relative to the sex offender registry",
  // The town manager's appointment; the select board's.
  "An Act to amend the town charter of Ipswich"
]

const chambersOf = (bills: ThreadBill[]) =>
  new Set(bills.map(({ id }) => id[0]))

/**
 * Whether groups of bills under one title are a House bill and its Senate
 * companion, heard on different days. Committees often hear the two apart, and
 * a reader who finds only the one sent to study would think the proposal over.
 *
 * Only a House side and a Senate side are: two House bills under one title,
 * heard apart, are as often two proposals ("An Act relative to roadway
 * safety"). So are a bill and one that already became law, which is a later
 * proposal under its title. Of the 98 such pairs of the 2025-2026 session, 89
 * have most of their words in common, six say the same thing in other words,
 * and three do different things (APART).
 */
export function areCompanions(groups: ThreadBill[][]): boolean {
  if (groups.length !== 2) return false
  const [one, other] = groups.map(chambersOf)
  if (one.size !== 1 || other.size !== 1 || [...one][0] === [...other][0])
    return false
  const key = filedTitleKey(groups[0][0].title)
  if (APART.some(title => filedTitleKey(title) === key)) return false
  return !groups.flat().some(({ actions }) => actions.some(becameLaw))
}
