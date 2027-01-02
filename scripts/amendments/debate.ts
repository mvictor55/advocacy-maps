import type { Debate } from "../../functions/src/shared/amendments/debates"
import {
  closestTo,
  readyAmendment,
  trace,
  Traced,
  unitsOf,
  wordingIn
} from "../../functions/src/shared/amendments/debate"
import type { InBill } from "../../functions/src/shared/amendments/facts"
import { MATCHES_FROM } from "../../functions/src/shared/omnibus/pieces"
import { billSections } from "../../functions/src/shared/omnibus/text"
import type { ReadAmendment } from "./read"

/** A section, traced to the amendments, and in the House to a member's. */
export type TracedSection = Traced & { member: string | null }

/** Traces the sections of a version that passed, and looks for the wording of
 * each amendment that a consolidated one lists. */
export function traceDebate(
  { draft, passed, branch }: Debate,
  textOf: (bill: string) => string,
  amendments: readonly ReadAmendment[]
) {
  const ids = new Map<string, number>()
  const before = unitsOf(billSections(textOf(draft)), ids)
  const after = unitsOf(billSections(textOf(passed)), ids)
  const own = amendments.filter(
    one => one.bill === draft && one.branch === branch
  )
  const adopted = own
    .filter(({ outcome, whole }) => outcome === "adopted" && !whole)
    .map(one => readyAmendment(one, before, ids))
  const traced = trace(before, after, adopted, ids)
  const listed = own
    .filter(({ under }) => under.length > 0)
    .map(one => ({ one, ready: readyAmendment(one, before, ids) }))
  // How many sections each member's amendment matches: of two that match one
  // as closely, the one with more is the likelier source.
  const often = new Map<string, number>()
  const memberOf = ({ section, was, by }: Traced) => {
    const under = listed.filter(({ one }) =>
      one.under.some(letter => by.includes(letter))
    )
    return under.length === 0
      ? null
      : closestTo(
          section,
          before.find(({ label }) => label === was) ?? null,
          under.map(({ ready }) => ready),
          MATCHES_FROM,
          often
        )?.number ?? null
  }
  for (const number of traced.map(memberOf))
    if (number) often.set(number, (often.get(number) ?? 0) + 1)
  const inBill = new Map<string, InBill>()
  for (const { one, ready } of listed) {
    const share = wordingIn(ready, traced, adopted, ids)
    if (share !== null)
      inBill.set(
        one.number,
        share >= MATCHES_FROM ? "all" : share > 0 ? "part" : "none"
      )
  }
  const sections: TracedSection[] = traced.map(one => ({
    ...one,
    member: memberOf(one)
  }))
  return { sections, inBill }
}
