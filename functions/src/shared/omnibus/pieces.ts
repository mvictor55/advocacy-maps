import {
  likeness,
  mostAlike,
  countWords,
  numbered
} from "../proposals/likeness"
import { billSections, LawPlace, lawPlaces } from "./text"
import type { BillSection } from "./text"

/**
 * How much of one bill is in another, section by section: the fixed rule by
 * which MAPLE finds a proposal inside another bill.
 *
 * 1. Each bill is read as its sections. Where one section writes a law of two
 *    sections or more, it is that law's own sections that are compared and
 *    counted: a whole new law is often one section of a bill.
 * 2. Two sections match where at least 80% of their words are the same, in the
 *    same order: twice the words they share, divided by the words of both.
 *    Every word counts. From 60% up they are close, which is not a match.
 * 3. Two kinds of section are skipped whole: those that only borrow money, and
 *    those that only say when others take effect.
 * 4. Each section has one match at most, the closest first.
 *
 * Short sections can be 80% the usual words for changing a law, and share
 * nothing else. So AI then says whether a match makes the change the bill is
 * for (decided.ts). It can only rule one out: nothing but the text makes one.
 */

/** Two sections match from this score up. */
export const MATCHES_FROM = 0.8
/** From this one up they are close. */
export const CLOSE_FROM = 0.6

/** A section of a bill, or one of the law's own sections it writes. */
export type Piece = {
  /** The bill's section, as it is numbered: "42". "" where it has none. */
  section: string
  /** The section of the new law, where the bill's section has several: "4". */
  inner: string | null
  text: string
  /** Where in the law it goes, for AI to be told of. The rule doesn't ask. */
  places: LawPlace[]
}

/** "1", "1:4" for section 4 of the law that section 1 writes. */
export const pieceKey = ({
  section,
  inner
}: Pick<Piece, "section" | "inner">) =>
  inner === null ? section : `${section}:${inner}`

/** A section of the law, as a bill writes it out: "Section 4. Consumer ...". */
const OWN_SECTION = /^["“”]?\s?Section (\d+[A-Z]*(?: ?(?:[½¼¾]|\d\/\d))?)[.:]/

/** One that the text runs into the paragraph before it: "... at any point.
 * Section 2NNNNNN. (a) There shall be". */
const RUN_IN = /(?<=[.”"] )(?=Section \d+[A-Z]*(?: ?(?:[½¼¾]|\d\/\d))?\. )/

/** The law's own sections a section of a bill writes, where there are two or
 * more. What comes before the first is where they go. */
function ownSections({ paragraphs }: BillSection) {
  const found: { number: string; paragraphs: string[] }[] = []
  for (const paragraph of paragraphs.flatMap(one => one.split(RUN_IN))) {
    const number = OWN_SECTION.exec(paragraph)?.[1]
    if (number) found.push({ number, paragraphs: [paragraph] })
    else found[found.length - 1]?.paragraphs.push(paragraph)
  }
  return found.length > 1 ? found : []
}

/** Every word of a section, of letters and numbers, in lower case. */
const wordsIn = (text: string): string[] =>
  text.toLowerCase().match(/[a-z0-9]+/g) ?? []

/** "This act shall take effect ...", "Sections 63 and 64 shall apply ...". */
const TAKES_EFFECT =
  /^(?:effective date\W+|except as [^,]{0,80}, )?(?:the )?(?:provisions of )?(?:this act|(?:sub)?sections? \d[^.]{0,200}?)?\s?(?:shall|will) (?:only )?(?:take effect|go into effect|become effective|be effective|apply|expire|not take effect)\b/i
/** A day counted from the bill's own: "180 days after the passage of this
 * act". */
const FROM_THIS_ACT =
  /\b(?:effective date|passage|enactment) of (?:this|the) act\b/i
const CHANGES = /\b(?:is|are) hereby (?:further )?(?:amended|repealed)/i
/** The usual wording that borrows money, the same in every bill that does. */
const BONDS =
  /\bstate treasurer (?:shall|may)\b[^.]*\bissue and sell\b[^.]*\bbonds\b|\bbonds?\b[^.]*\barticle LXII of the amendments\b|\barticle LXII of the amendments\b[^.]*\bbonds?\b/i

/** The most words of a section that only gives a day, and of one that only
 * borrows. Longer, it does something else as well. */
const LONGEST = { day: 120, fromThisAct: 40, borrows: 300 }

/** Whether a section is skipped: it only borrows money, or only says when
 * others take effect. One that writes either into the law is not. */
export function isSkipped(text: string): boolean {
  // A petition's last section runs on into the names of who signed it.
  const words = wordsIn(text.split("FIRST TEN SIGNERS")[0]).length
  if (words === 0) return true
  if (CHANGES.test(text)) return false
  return (
    (words <= LONGEST.day && TAKES_EFFECT.test(text)) ||
    (words <= LONGEST.fromThisAct && FROM_THIS_ACT.test(text)) ||
    (words <= LONGEST.borrows && BONDS.test(text))
  )
}

/** A bill's sections as the rule compares and counts them. */
export function piecesOf(text: string): Piece[] {
  const sections = billSections(text)
  const places = lawPlaces(sections)
  return sections.flatMap((section, i) => {
    const own = ownSections(section)
    const all = section.paragraphs.join("\n")
    const pieces: Piece[] =
      own.length > 0
        ? own.map(({ number, paragraphs }) => {
            const text = paragraphs.join("\n")
            return {
              section: section.number,
              inner: number,
              text,
              places: places[i].filter(
                place => place.section === number || !place.section
              )
            }
          })
        : [
            {
              section: section.number,
              inner: null,
              text: all,
              places: places[i]
            }
          ]
    return pieces.filter(({ text }) => !isSkipped(text))
  })
}

type Read = Piece & { words: Int32Array; counts: Map<number, number> }

/** A text's pieces with their words counted, ready to compare. `ids` is shared
 * by all the texts to be compared. */
export const readPieces = (text: string, ids: Map<string, number>): Read[] =>
  piecesOf(text).map(piece => {
    const words = numbered(wordsIn(piece.text), ids)
    return { ...piece, words, counts: countWords(words) }
  })

/** How much of two sections is the same, or 0 where it is under `from`. The
 * first two lines only save time: no score can be over what they come to. */
function scoreOf(a: Read, b: Read, from: number): number {
  const length = a.words.length + b.words.length
  if ((2 * Math.min(a.words.length, b.words.length)) / length < from) return 0
  if (mostAlike(a.counts, b.counts, length) < from) return 0
  const score = likeness(a.words, b.words)
  return score < from ? 0 : score
}

/** A section of one bill and the section of another it is closest to. */
export type Found = { piece: Piece; other: Piece; score: number }

/** Each section of a bill that is at least `from` the same as one of another's,
 * with the closest. No section is used twice. */
export function closest(
  small: Read[],
  big: Read[],
  from = CLOSE_FROM
): Found[] {
  const pairs = small.flatMap((piece, i) =>
    big.flatMap((other, j) => {
      const score = scoreOf(piece, other, from)
      return score > 0 ? [{ i, j, piece, other, score }] : []
    })
  )
  pairs.sort((x, y) => y.score - x.score || x.i - y.i || x.j - y.j)
  const [used, taken] = [new Set<number>(), new Set<number>()]
  return pairs
    .filter(({ i, j }) => {
      if (used.has(i) || taken.has(j)) return false
      used.add(i)
      taken.add(j)
      return true
    })
    .sort((x, y) => x.i - y.i)
    .map(({ piece, other, score }) => ({ piece, other, score }))
}

/** How much of one text is in another: its sections that count, and how many
 * of them have a match there. */
export function howMuch(small: string, big: string) {
  const ids = new Map<string, number>()
  const mine = readPieces(small, ids)
  const found = closest(mine, readPieces(big, ids), MATCHES_FROM)
  return { found, of: mine.length }
}
