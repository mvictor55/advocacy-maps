import { byNumber } from "../proposals/group"
import type { Carried, Check } from "./types"

/**
 * From the pairs of sections that match (pieces.ts) to what MAPLE says
 * is in a bill. Most are settled by the rule. AI is asked of the rest (asksAi in
 * pieces.ts), and one that it was unsure of, or never saw, is no match: the
 * default holds. AI, and then a person, can only take a pair out.
 */

/** A section of a bill and the one of a carrier's text it matches. */
export type Pair = {
  bill: string
  section: string
  version: string
  other: string
  /** How many sections of the bill count. */
  of: number
  /** The values that differ: the carrier's, then the bill's own. */
  values: [theirs: string, mine: string][]
  /** Whether AI is asked about it, or the rule settles it. */
  asks: boolean
}

/** The pair alone. */
export type PairKey = Omit<Pair, "of" | "values" | "asks">

/** What AI said of a pair (llm/carried_proposal_guide.md). */
export type Answer = PairKey & {
  answer: "yes" | "no" | "unsure"
  why: string
  differs: string
}

/** A section whose words match, and that AI or a person ruled out. */
export type RuledOut = {
  bill: string
  version: string
  section: string
  other: string
  by: "ai" | "person"
  /** Whether AI could not tell. It is then no match either. */
  unsure: boolean
  why: string
}

const keyOf = ({ bill, section, version, other }: PairKey) =>
  [bill, section, version, other].join(" ")

export function decide(
  pairs: readonly Pair[],
  answers: readonly Answer[],
  checks: readonly Check[] = []
): { carried: Carried[]; ruledOut: RuledOut[]; unseen: Pair[] } {
  const said = new Map(answers.map(answer => [keyOf(answer), answer]))
  const carried = new Map<
    string,
    Carried & {
      sections: [string, string][]
      values: [string, string][]
      differ: Set<string>
    }
  >()
  const ruledOut: RuledOut[] = []
  const unseen: Pair[] = []
  for (const pair of pairs) {
    const { bill, section, version, other, of, values, asks } = pair
    const at = { bill, version, section, other }
    const check = checks.find(
      check => check.bill === bill && check.version === version
    )
    const answer = said.get(keyOf(pair))
    if (check && !check.holds) {
      ruledOut.push({ ...at, by: "person", unsure: false, why: check.why })
      continue
    }
    if (asks && !answer) {
      unseen.push(pair)
      continue
    }
    if (asks && answer && answer.answer !== "yes") {
      ruledOut.push({
        ...at,
        by: "ai",
        unsure: answer.answer === "unsure",
        why: answer.why
      })
      continue
    }
    const key = `${bill} ${version}`
    const match = carried.get(key) ?? {
      bill,
      version,
      sections: [],
      of,
      differs: "",
      values: [],
      differ: new Set<string>()
    }
    match.sections.push([section, other])
    for (const [theirs, mine] of values)
      if (!match.values.some(one => one[0] === theirs && one[1] === mine))
        match.values.push([theirs, mine])
    // Said of some that the rule settles now, when AI still read those.
    if (answer?.differs) match.differ.add(answer.differs.trim())
    if (asks) match.byAi = true
    carried.set(key, match)
  }
  return {
    carried: Array.from(carried.values(), ({ differ, ...match }) => {
      const differs = Array.from(differ).join(" ")
      return {
        ...match,
        differs,
        values: match.values.filter(
          ([theirs, mine]) =>
            !differs.includes(theirs) || !differs.includes(mine)
        )
      }
    }).sort(
      (a, b) => byNumber(a.bill, b.bill) || byNumber(a.version, b.version)
    ),
    ruledOut,
    unseen
  }
}
