import {
  lineageLinks,
  reportsOn,
  sendsOn,
  studyOrders,
  ThreadBill
} from "../lineage"
import { stageOf, STAGES } from "../stage"

/**
 * Where bills went, as the Legislature's record says.
 *
 * A committee can write a new draft in place of a bill, or of several, and a
 * chamber can print a bill it amended under a new number. The bill before is
 * then `replaced`. A committee can also attach a bill to another on the same
 * subject, whose text stays as it was: `attached`. And one chamber prints the
 * text it put in the other's bill under a number of its own, while the bill
 * itself goes on under the number it had: that printing is a `text` of it.
 *
 * A move joins no proposals. What makes one is the bills' text (group.ts); a
 * move leads from one proposal to the next.
 */
export type Move = {
  from: string
  to: string
  how: "replaced" | "attached" | "text"
  /** Whether a new draft was written from it, which an amendment printed
   * under a number of its own is not. */
  drafted: boolean
  /** The Legislature's own words, and the bill whose record has them. */
  action: string
  on: string
  /** The day of them, where the record has one. */
  date: string | null
  /** The first line that ties the two, which can be a committee's that
   * recommended the new draft, a week before the chamber took it. */
  first: { action: string; date: string | null }
}

/** On a bill that went with another whose text stayed as it was. */
const ATTACHED = /^accompanied [HS]\.?\s?\d|^consolidated with/i

/** On a bill that took others in, and wrote nothing new. */
const TOOK_IN = /^accompanied by|consolidated with/i

/** On a new draft, the bills it was written from. */
const WRITTEN_FROM = /\bnew draft\b|^also based on|^new text of/i

/** Also on a bill a new draft was written from: "New draft substituted". */
const NEW_DRAFT = /\bnew draft\b/i

type Line = { action: string; at: number; bill: ThreadBill }

const dateOf = ({ bill, at }: Line) => bill.dates?.[at] ?? null

const reach = (bill: ThreadBill, from = 0) =>
  STAGES.indexOf(
    stageOf(
      [
        bill.actions.slice(from).map((action, i) => ({
          action,
          branch: bill.branches?.[from + i] ?? ""
        }))
      ],
      false
    )
  )

/** Every move among the bills at hand, one for each two bills the record ties.
 * A study order is none: it gathers bills that have nothing in common. */
export function movesAmong(bills: Map<string, ThreadBill>): Move[] {
  const orders = studyOrders(bills.values())
  // What each two bills' records say of each other, by the bill the line is
  // about and the one whose record has it.
  const ties = new Map<string, Line[]>()
  const key = (one: string, other: string) => [one, other].sort().join(" ")
  for (const bill of bills.values()) {
    if (orders.has(bill.id)) continue
    const said = bill.actions.map(a => a.trim().replace(/\s+/g, " "))
    for (const link of lineageLinks(bill)) {
      if (link.kind !== "lineage" || orders.has(link.to)) continue
      const line = {
        action: link.action,
        at: said.lastIndexOf(link.action),
        bill
      }
      const pair = key(bill.id, link.to)
      ties.set(pair, [...(ties.get(pair) ?? []), line])
    }
  }
  return [...ties].map(([pair, lines]) => {
    const [a, b] = pair.split(" ")
    return moveBetween(a, b, lines, bills)
  })
}

function moveBetween(
  a: string,
  b: string,
  lines: Line[],
  bills: Map<string, ThreadBill>
): Move {
  const other = (id: string) => (id === a ? b : a)
  const linesOf = (id: string) => lines.filter(line => line.bill.id === id)
  const last = (own: Line[]) =>
    own.length > 0 ? own.reduce((x, y) => (y.at >= x.at ? y : x)) : undefined
  /** The line that sends a bill to the other for good: nothing more was done
   * to it since. */
  const sent = (id: string) => {
    const line = last(linesOf(id).filter(({ action }) => sendsOn(action)))
    const since = line && reach(line.bill, line.at + 1)
    return line && (since === 0 ? line : undefined)
  }
  const reported = (id: string) =>
    linesOf(id).find(({ action }) => reportsOn(action))
  const [reachA, reachB] = [a, b].map(id => {
    const bill = bills.get(id)
    return bill ? reach(bill) : 0
  })
  const drafted = (id: string) =>
    linesOf(id).some(
      ({ action }) => !sendsOn(action) && !TOOK_IN.test(action.trim())
    )

  const goesTo = (): string => {
    // A conference committee's report is the bill it settled.
    if (reported(a) || reported(b)) return reported(a) ? a : b
    if (Boolean(sent(a)) !== Boolean(sent(b))) return sent(a) ? b : a
    if (reachA !== reachB) return reachA > reachB ? a : b
    if (drafted(a) !== drafted(b)) return drafted(a) ? a : b
    // One that took the other in, though neither got further.
    return linesOf(a).some(({ action }) => TOOK_IN.test(action)) ? a : b
  }
  const to = goesTo()
  const from = other(to)
  const line =
    sent(from) ??
    reported(to) ??
    last(linesOf(from)) ??
    last(linesOf(to)) ??
    lines[0]
  const earliest = [line, ...lines].reduce((x, y) =>
    (dateOf(y) ?? "9999") < (dateOf(x) ?? "9999") ? y : x
  )
  const written = linesOf(to).some(({ action }) => WRITTEN_FROM.test(action))
  const how =
    reported(to) || written
      ? "replaced"
      : ATTACHED.test(line.action) || TOOK_IN.test(line.action)
      ? "attached"
      : // Printed on the way, while the other kept its number.
      drafted(from) || linesOf(to).some(({ action }) => sendsOn(action))
      ? "text"
      : "replaced"
  return {
    from,
    to,
    how,
    drafted:
      how === "replaced" &&
      (written || linesOf(from).some(({ action }) => NEW_DRAFT.test(action))),
    action: line.action,
    on: line.bill.id,
    date: dateOf(line),
    first: { action: earliest.action, date: dateOf(earliest) }
  }
}
