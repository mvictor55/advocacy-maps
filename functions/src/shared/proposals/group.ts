import { SAME_FROM } from "./likeness"
import { nameOthers } from "./people"
import type { Person } from "./people"

/**
 * Which bills are one proposal, by a fixed rule:
 *
 * 1. Bills whose texts are at least 95% the same are one proposal
 *    (likeness.ts). A bill joins if it is that close to any bill in it. Titles
 *    don't count, and neither does one bill replacing another.
 * 2. Bills for different towns, or about different people, are never one. The
 *    town is the one the Legislature lists on the bill. The person is read from
 *    its title (people.ts).
 *
 * Two bills can also be told apart by a person or by AI (saved.ts, decided.ts),
 * when their texts match and they are about different subjects. Another date,
 * amount, percentage or length of time is no reason to, and neither is something
 * that one adds or leaves out, such as an exemption. Nothing but the text can put
 * two together.
 *
 * The closest pairs are joined first, so a bill with no town that matches bills
 * from two goes with the one it matches best.
 */

/** What the Legislature numbers like a bill and that proposes nothing of the
 * kind: orders, messages, reports, letters, opinions and greetings. */
const NO_PROPOSAL =
  /order|message|report|transmittal|communication|opinion|ceremonial/i

/** Whether a document is a bill, a resolve or a proposal for an amendment to
 * the constitution, by its type and its title as the Legislature gives them.
 * What it calls an amendment is a new draft of a bill where it is titled as
 * one ("An Act improving…"), and otherwise an amendment offered to a bill. */
export const isProposal = (type: string, title: string) =>
  !NO_PROPOSAL.test(type) &&
  (type !== "Amendment" || /^(?:an act|a? ?resolves?)\b/i.test(title.trim()))

/** A bill as the rule needs it. */
export type ToGroup = {
  id: string
  /** The city or town the Legislature lists it under. */
  town?: string | null
  people?: readonly Person[]
  /** Whether it is about one person whose name can't be read: it stays by
   * itself until somebody reads it. */
  unnamed?: boolean
}

/** Two bills and how much of their texts is the same. */
export type Pair = readonly [a: string, b: string, score: number]

/** Bill numbers in the order lists show them: House first, then by number. */
export const byNumber = (a: string, b: string) =>
  a[0].localeCompare(b[0]) || Number(a.slice(1)) - Number(b.slice(1))

const pairKey = (a: string, b: string) => (a < b ? `${a} ${b}` : `${b} ${a}`)

/**
 * The proposals some bills make, each a list of numbers. A bill that matches
 * no other is a proposal of its own.
 */
export function groupBills(
  bills: readonly ToGroup[],
  pairs: readonly Pair[],
  apart: readonly (readonly [string, string])[] = []
): string[][] {
  const known = new Map(bills.map(bill => [bill.id, bill]))
  const split = new Set(apart.map(([a, b]) => pairKey(a, b)))
  const never = (a: ToGroup, b: ToGroup) =>
    Boolean(a.unnamed || b.unnamed) ||
    Boolean(a.town && b.town && a.town !== b.town) ||
    nameOthers(a.people ?? [], b.people ?? []) ||
    split.has(pairKey(a.id, b.id))

  const groupOf = new Map(bills.map(bill => [bill.id, [bill]]))
  const closest = pairs
    .filter(
      ([a, b, score]) => score >= SAME_FROM && known.has(a) && known.has(b)
    )
    .map(([a, b, score]) => ({ a, b, score, key: pairKey(a, b) }))
    .sort((x, y) => y.score - x.score || x.key.localeCompare(y.key))
  for (const { a, b } of closest) {
    const [one, other] = [groupOf.get(a)!, groupOf.get(b)!]
    if (one === other || one.some(x => other.some(y => never(x, y)))) continue
    one.push(...other)
    for (const { id } of other) groupOf.set(id, one)
  }
  return [...new Set(groupOf.values())]
    .map(group => group.map(({ id }) => id).sort(byNumber))
    .sort((a, b) => byNumber(a[0], b[0]))
}
