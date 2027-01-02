import type { Share } from "./happened"
import type { Carrier, InsideProposal, InsideText } from "./types"

/** Whose text has a proposal: a chamber's, the one both agreed to, or the
 * Governor's, which the carrier began as. */
export type TextOf = "Governor" | "House" | "Senate" | "final"

/** The texts that have a proposal, in the order the carrier went. */
export function textsOf(
  { versions, final }: Pick<Carrier, "versions" | "final">,
  { texts }: Pick<InsideProposal, "texts">
): (InsideText & { bill: string; of: TextOf })[] {
  const order: { bill: string; of: TextOf }[] = [
    ...versions.map(({ bill, branch }) => ({ bill, of: branch })),
    ...(final ? [{ bill: final.bill, of: "final" as const }] : [])
  ]
  const known = new Set(order.map(({ bill }) => bill))
  return [
    ...Object.keys(texts)
      .filter(bill => !known.has(bill))
      .map(bill => ({ bill, of: "Governor" as const })),
    ...order
  ].flatMap(one => {
    const text = texts[one.bill]
    return text ? [{ ...one, ...text }] : []
  })
}

/** What a carrier's own texts have of a proposal that was read from them: all
 * of it, wherever it is there. The Governor's version is no chamber's. */
export const asInside = (
  carrier: Pick<Carrier, "versions" | "final">,
  inside: Pick<InsideProposal, "texts">
): Share[] =>
  textsOf(carrier, inside)
    .filter(({ of }) => of !== "Governor")
    .map(({ bill }) => ({
      version: bill,
      bill: null,
      found: 1,
      of: 1,
      differs: "",
      values: []
    }))
