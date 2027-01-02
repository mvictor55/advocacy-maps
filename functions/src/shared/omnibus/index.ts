import { carriers as carriers194 } from "./194/carriers"
import { carried as carried194, checks as checks194 } from "./194/carried"
import { inside as inside194 } from "./194/inside"
import type { Carried, Carrier, Check, InsideProposal } from "./types"

export * from "./types"
export * from "./ending"
export * from "./happened"
export * from "./insideNow"

/** All there is on file of a session's omnibus proposals and the other bills
 * that carry proposals. */
export type Omnibus = {
  court: number
  carriers: readonly Carrier[]
  inside: readonly InsideProposal[]
  carried: readonly Carried[]
  checks: readonly Check[]
}

const NONE: Omnibus = {
  court: 0,
  carriers: [],
  inside: [],
  carried: [],
  checks: []
}

export const OMNIBUS: readonly Omnibus[] = [
  {
    court: 194,
    carriers: carriers194,
    inside: inside194,
    carried: carried194,
    checks: checks194
  }
]

export const omnibusOf = (court: number): Omnibus =>
  OMNIBUS.find(one => one.court === court) ?? { ...NONE, court }

/** The proposals read from a carrier's own texts. */
export const insideOf = (
  { inside }: Pick<Omnibus, "inside">,
  { key }: Pick<Carrier, "key">
) => inside.filter(({ carrier }) => carrier === key)
