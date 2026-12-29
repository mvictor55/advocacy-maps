import {
  longestRun,
  runsOf,
  sharedStretches,
  Words,
  wordsIn,
  wordsOf
} from "./compare"
import type { InFinal, MatchKind } from "./types"
import { BillSection, billSections, bodyOf, LawPlace, lawPlaces } from "./text"

/**
 * Which sections of a bigger bill are like a smaller bill's, by their words
 * and the sections of law they change. This is the whole of the decision: no
 * AI has a part in it.
 *
 * - "shares": at least 50 of the same words, a run of 20 or more among them,
 *   and a quarter of either section. A short section can have fewer, if it is
 *   nearly all there.
 * - "similar": at least 25 of the same words, a run of 12 or more among them,
 *   and either both change the same section of law or 15 per cent of the
 *   smaller bill's section is there.
 *
 * What does not count: the words every bill has, and words already in the law
 * a section would change. Two bills that both write out today's law share it
 * with the law, and not with each other. Nor does a section that only says
 * when others take effect, or makes money available in the usual form.
 */
export type SectionPair = {
  kind: MatchKind
  /** The smaller bill's section and the bigger's, as each is numbered. */
  section: string
  bigSection: string
  /** Words shared, the longest run of them, and what part of each section
   * they are. */
  shared: number
  longest: number
  ofSection: number
  ofBigSection: number
  /** The section of law both change, where there is one. */
  law: string | null
  /** The longest run they share, as the bigger bill has it. */
  passage: string
}

export type ReadSection = BillSection & {
  body: string
  words: Words
  runs: ReadonlySet<string>
  places: LawPlace[]
}

export function readSections(text: string): ReadSection[] {
  const sections = billSections(text)
  const places = lawPlaces(sections)
  return sections.map((section, i) => {
    const body = bodyOf(section)
    const words = wordsOf(body)
    return {
      ...section,
      body,
      words,
      runs: new Set(runsOf(words.words)),
      places: places[i]
    }
  })
}

/** The section of today's law two sections both change. */
export const sameLaw = (a: LawPlace[], b: LawPlace[]): string | null => {
  const found = a.find(
    p =>
      p.section &&
      !p.isNew &&
      b.some(
        q => !q.isNew && q.chapter === p.chapter && q.section === p.section
      )
  )
  return found ? `${found.chapter}:${found.section}` : null
}

/** "Sections 63, 64 and 72 shall take effect ...". */
const ONLY_WHEN =
  /^(?:(?:the )?provisions of )?(?:this act|(?:sub)?sections? \d[^.]{0,200}?) shall (?:take effect|apply|expire|be effective|not take effect)/i

/** The sections every bill that spends or borrows has, in the same words: the
 * lead of its list of sums, and its bonds. */
const SUMS = /^to (?:provide for|meet)\b[^.]*\bsums set forth\b/i
const BONDS =
  /\bstate treasurer shall\b[^.]*\bissue and sell bonds\b|\barticle LXII of the amendments\b/i

/** Whether two sections have nothing to compare. A bigger bill's list of sums
 * can hold what a smaller bill asks for; a smaller bill's own list is only its
 * lead. */
const nothingIn = (small: ReadSection, big: ReadSection) =>
  SUMS.test(small.body) ||
  [small, big].some(({ body }) => ONLY_WHEN.test(body) || BONDS.test(body))

/** What one section shares with another, or null where that is too little to
 * say. `common` has the runs that do not count. */
export function pairOf(
  small: ReadSection,
  big: ReadSection,
  common: { has(run: string): boolean }
): SectionPair | null {
  if (nothingIn(small, big)) return null
  const stretches = sharedStretches(big.words.words, small.runs, common)
  const [from, to] = longestRun(big.words.words, small.words.words, common)
  const longest = to - from
  const law = sameLaw(small.places, big.places)
  const mine = wordsIn(sharedStretches(small.words.words, big.runs, common))
  const ofSection = mine / small.words.words.length
  const ofBigSection = wordsIn(stretches) / big.words.words.length
  const most = Math.max(ofSection, ofBigSection)
  const kind: MatchKind | null =
    longest >= 20 && (most >= 0.8 || (mine >= 50 && most >= 0.25))
      ? "shares"
      : longest >= 12 && mine >= 25 && (law ? most >= 0.1 : ofSection >= 0.15)
      ? "similar"
      : null
  return (
    kind && {
      kind,
      section: small.number,
      bigSection: big.number,
      shared: mine,
      longest,
      ofSection,
      ofBigSection,
      law,
      passage: big.body.slice(big.words.at[from][0], big.words.at[to - 1][1])
    }
  )
}

/** What became of a section in the final text: there word for word, there and
 * changed, or left out. Null `section`, `leftOut`: nothing there is like it. */
export function inFinal(
  section: ReadSection,
  final: { bill: string; sections: ReadSection[] },
  common: { has(run: string): boolean }
): InFinal {
  const { bill } = final
  // The final text can write two sections where a version wrote one.
  const all = ({ words }: ReadSection) => ` ${words.words.join(" ")} `
  const same = final.sections.find(other => all(other).includes(all(section)))
  if (same) return { bill, section: same.number, result: "same" }
  const best = final.sections
    .flatMap(other => pairOf(section, other, common) ?? [])
    .sort((a, b) => b.shared - a.shared)[0]
  return best
    ? { bill, section: best.bigSection, result: "changed" }
    : { bill, section: null, result: "leftOut" }
}
