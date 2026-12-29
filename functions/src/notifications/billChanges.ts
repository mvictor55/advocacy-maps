import { BillHistory } from "../bills/types"
import { onwardLinks, readAction, studyOrders, ThreadBill } from "../shared"

/**
 * What a committee did with a bill, read from the lines the Legislature
 * added to its history. Only wordings whose meaning is settled are read, by
 * the readings the issue pages use (shared/lineage.ts, shared/outcome.ts);
 * any other line is no change.
 *
 * - newNumber: the bill is carried on by another bill number: a new draft,
 *   a substitute, the bill it was folded into ("Accompanied a new draft, see
 *   H4746", "Accompanied S43", "New draft substituted, see S3116",
 *   "Reprinted, as amended, see S2619"), or its conference committee's
 *   report ("Reported by H5350").
 * - study: the bill was placed in a study order ("Accompanied a study order,
 *   see H4678"), and nothing has happened to it since.
 * - adverse: a committee reported it adversely or recommended that it ought
 *   not to pass.
 * - favorable: a committee reported it favorably or recommended that it
 *   ought to pass.
 *
 * In that order where one day's lines say more than one: a bill reported
 * favorably and then given a new number is news of the new number.
 */
export const BILL_CHANGES = [
  "newNumber",
  "study",
  "adverse",
  "favorable"
] as const
export type BillChangeKind = (typeof BILL_CHANGES)[number]

export type BillChange = {
  kind: BillChangeKind
  /** The Legislature's line, as plain text. */
  action: string
  /** Who took it: "House", "Senate" or "Joint". */
  branch: string
  /** The day of the line, as 2026-03-02. */
  date: string
  /** The number that carries the bill on, for a newNumber. */
  newBillId: string | null
}

/** A line older than this is not news, however it came to be added: the
 * scraper reads each bill about once a day. */
export const RECENT_DAYS = 30

const DAY = 24 * 60 * 60 * 1000

/** An action as plain text on one line. The Legislature's lines can carry
 * markup. */
export const plainAction = (action: string) =>
  action
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim()

/** The day of a line, as 2026-03-02, or none where it has no date. */
const dayOf = (date: string | null | undefined) =>
  /^\d{4}-\d{2}-\d{2}/.exec(date ?? "")?.[0] ?? null

type Line = BillHistory[number]

const sameLine = (line: Line) =>
  `${dayOf(line.Date)}|${line.Branch}|${plainAction(line.Action)}`

/** The lines a bill's history has now that it did not have before. */
export function addedLines(before: BillHistory, after: BillHistory): Line[] {
  const had = new Set(before.map(sameLine))
  return after.filter(line => !had.has(sameLine(line)))
}

/** The numbers one line sends a bill on to. The line is read with those
 * before it: only on a bill that was in conference is "Reported, in part, by
 * H4240" the committee's report (shared/lineage.ts). */
const sentOnBy = (bill: ThreadBill, action: string) => [
  ...new Set(
    onwardLinks({
      ...bill,
      actions: [...bill.actions.map(plainAction), action]
    }).flatMap(link =>
      link.kind === "lineage" && link.action === action ? [link.to] : []
    )
  )
]

/** The bill numbers the added lines send the bill on to, study orders and
 * all: the bills to read before the change is read. */
export const numbersNamed = (bill: ThreadBill, added: Line[]): string[] => [
  ...new Set(added.flatMap(line => sentOnBy(bill, plainAction(line.Action))))
]

/**
 * The change the added lines make to a bill, or none. `bill` has its whole
 * history, oldest first. `others` are the bills the lines name, where MAPLE
 * has them: one titled as a study order is a study order though the line
 * does not call it one.
 */
export function readChange(
  bill: ThreadBill,
  added: Line[],
  now: Date,
  others: ThreadBill[] = []
): BillChange | null {
  const orders = studyOrders([bill, ...others])
  const latest = bill.actions[bill.actions.length - 1] ?? ""
  let found: BillChange | null = null
  for (const line of added) {
    const date = dayOf(line.Date)
    if (!date) continue
    if (now.getTime() - Date.parse(`${date}T00:00:00Z`) > RECENT_DAYS * DAY)
      continue
    const action = plainAction(line.Action)
    const read = readLine(action)
    if (!read) continue
    // Nothing has happened since a bill went to study, or it is not there.
    if (read.kind === "study" && plainAction(latest) !== action) continue
    // The more telling kind, and of one kind the later line.
    if (
      found &&
      BILL_CHANGES.indexOf(read.kind) > BILL_CHANGES.indexOf(found.kind)
    )
      continue
    found = { ...read, action, branch: line.Branch, date }
  }
  return found

  function readLine(
    action: string
  ): Pick<BillChange, "kind" | "newBillId"> | null {
    const sentTo = sentOnBy(bill, action)
    const numbers = sentTo.filter(id => !orders.has(id))
    if (numbers.length > 0) return { kind: "newNumber", newBillId: numbers[0] }
    // Sent on to a study order under its number alone.
    if (sentTo.length > 0) return { kind: "study", newBillId: null }
    const { outcome } = readAction(action)
    // A whole bill, not "Sections 1 to 3, inclusive, accompanied a study
    // order".
    if (outcome === "study" && /^accompanied a study order/i.test(action))
      return { kind: "study", newBillId: null }
    if (outcome === "adverse") return { kind: "adverse", newBillId: null }
    if (outcome === "advanced") return { kind: "favorable", newBillId: null }
    return null
  }
}
