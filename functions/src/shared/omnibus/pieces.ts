import {
  likeness,
  mostAlike,
  countWords,
  numbered
} from "../proposals/likeness"
import { Change, changesOf, Law, sameLaw } from "./changes"
import { billSections } from "./text"
import type { BillSection } from "./text"
import { isSameValue, Token, tokensOf, valueOf } from "./values"

/**
 * How much of one bill is in another, section by section: the fixed rule by
 * which MAPLE finds a proposal inside another bill.
 *
 * 1. Each bill is read as its sections, without a printed page's line numbers
 *    (text.ts). Where one section writes a law of two sections or more, it is
 *    that law's own sections that are compared and counted: a whole new law is
 *    often one section of a bill.
 * 2. What a section says first is read for the law it changes, and left out
 *    (changes.ts). Two sections match only if they change the same law.
 * 3. Then only the words each strikes and adds are compared. They match where
 *    at least 80% are the same, in the same order: twice the words they share,
 *    divided by the words of both. From 60% up they are close, which is not a
 *    match. Dates, amounts, percentages and lengths of time are blanks
 *    (values.ts), and listed as differences after. Two repeals of the same law
 *    match.
 * 4. Two sections that name no law are compared by all their words. Those that
 *    only borrow money, or only say when others take effect, are skipped.
 * 5. Each section has one match at most, the closest first.
 *
 * That settles two sections that change a chapter of the law that exists. Where
 * they write a new chapter, or name no law, AI is then asked whether the match
 * makes the change the bill is for (asksAi). It can only rule one out: nothing
 * but the text makes one.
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
  /** What it does to the law; null where it names none that it changes. */
  change: Change | null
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
export function ownSections({ paragraphs }: Pick<BillSection, "paragraphs">) {
  const found: { number: string; paragraphs: string[] }[] = []
  for (const paragraph of paragraphs.flatMap(one => one.split(RUN_IN))) {
    const number = OWN_SECTION.exec(paragraph)?.[1]
    if (number) found.push({ number, paragraphs: [paragraph] })
    else found[found.length - 1]?.paragraphs.push(paragraph)
  }
  return found.length > 1 ? found : []
}

/** Every word of a text, of letters and numbers, in lower case. */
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
/** "Section 190 is hereby repealed": a day for one of the bill's own. */
const ENDS_ITS_OWN =
  /^(?:sub)?sections? [^a-z]*(?:(?:and|to|inclusive|of this act)[^a-z]*)*(?:is|are) hereby repealed\.?$/i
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
  if (words === 0 || ENDS_ITS_OWN.test(text.trim())) return true
  if (CHANGES.test(text)) return false
  return (
    (words <= LONGEST.day && TAKES_EFFECT.test(text)) ||
    (words <= LONGEST.fromThisAct && FROM_THIS_ACT.test(text)) ||
    (words <= LONGEST.borrows && BONDS.test(text))
  )
}

/** The law that one section of a new law goes into: the one it takes the
 * place of, or the chapter it is new in. */
export const innerLaw = (law: Law, number: string): Law =>
  law.sections.includes(number.replace(/ /g, ""))
    ? { ...law, sections: [number.replace(/ /g, "")] }
    : { of: law.of, chapter: law.chapter, sections: [], isNew: true }

/** A new section's own number, which two bills can give differently. */
export const withoutNumber = (text: string) =>
  text.replace(/^\s*["“”]?\s?Section \d+[A-Z]*(?: ?(?:[½¼¾]|\d\/\d))?[.:]/, "")

/** A bill's sections as the rule compares and counts them. */
export function piecesOf(text: string): Piece[] {
  const sections = billSections(text)
  const changes = changesOf(sections)
  return sections.flatMap((section, i) => {
    const change = changes[i]
    const own = ownSections(section)
    const pieces: Piece[] =
      own.length > 0
        ? own.map(({ number, paragraphs }) => {
            const text = paragraphs.join("\n")
            return {
              section: section.number,
              inner: number,
              text,
              change: change && {
                law: innerLaw(change.law, number),
                words: withoutNumber(text),
                struck: "",
                strikes: ""
              }
            }
          })
        : [
            {
              section: section.number,
              inner: null,
              text: section.paragraphs.join("\n"),
              change: change && {
                ...change,
                words: withoutNumber(change.words)
              }
            }
          ]
    return pieces.filter(({ text }) => !isSkipped(text))
  })
}

type Read = Piece & {
  tokens: Token[]
  words: Int32Array
  counts: Map<number, number>
}

/** What a value is among the words: the same blank for all of them. */
const BLANK = "#"
export const wordsOf = (tokens: Token[]) =>
  tokens.map(token => ("word" in token ? token.word : BLANK))

/** A text's pieces with their words counted, ready to compare. `ids` is shared
 * by all the texts to be compared. */
export const readPieces = (text: string, ids: Map<string, number>): Read[] =>
  piecesOf(text).map(piece => {
    const tokens = tokensOf(piece.change ? piece.change.words : piece.text)
    const words = numbered(wordsOf(tokens), ids)
    return { ...piece, tokens, words, counts: countWords(words) }
  })

const values = (text: string) =>
  tokensOf(text)
    .map(token => ("value" in token ? valueOf(token.value) : token.word))
    .join(" ")
const plain = (text: string) => wordsIn(text).join(" ")

/** How much of two sections is the same, or 0 where it is under `from`. */
function scoreOf(a: Read, b: Read, from: number): number {
  if (a.change || b.change) {
    if (!a.change || !b.change || !sameLaw(a.change.law, b.change.law)) return 0
    // Two that only repeal, or strike a part by its name.
    if (a.words.length + b.words.length === 0)
      return plain(a.change.strikes) === plain(b.change.strikes) &&
        a.change.law.sections.length === b.change.law.sections.length
        ? 1
        : 0
    // With nothing but blanks to go by, they strike the same one or don't
    // match: "ninety" for "120", "sixty" for "75".
    const blank = (read: Read) => read.tokens.every(token => "value" in token)
    if (
      blank(a) &&
      blank(b) &&
      values(a.change.struck) !== values(b.change.struck)
    )
      return 0
  }
  // These two only save time: no score can be over what they come to.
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

/** Whether AI is asked about a match. Two sections that change the same chapter
 * of the law, one that exists, need no more than the rule: of 275 that AI read,
 * it ruled out none. Two new chapters can be written in the same stock words for
 * different things, and sections that name no law have only their words to go
 * by. */
export const asksAi = ({ piece, other }: Pick<Found, "piece" | "other">) =>
  !piece.change?.law.chapter || !other.change?.law.chapter

/** How much of one text is in another: its sections that count, and how many
 * of them have a match there. */
export function howMuch(small: string, big: string) {
  const ids = new Map<string, number>()
  const mine = readPieces(small, ids)
  const found = closest(mine, readPieces(big, ids), MATCHES_FROM)
  return { found, of: mine.length }
}

/** A date, an amount, a percentage or a length of time that two matching
 * sections give differently. */
export type OtherValue = { mine: string; theirs: string }

/** The values that two matching sections give differently, in the order of the
 * text: of the words they share, the blanks that were filled otherwise. */
export function otherValues(mine: Piece, theirs: Piece): OtherValue[] {
  const [a, b] = [mine, theirs].map(piece =>
    tokensOf(piece.change ? piece.change.words : piece.text)
  )
  const [x, y] = [wordsOf(a), wordsOf(b)]
  const wide = y.length + 1
  // How many words the rest of each text shares, from every two places.
  const shared = new Uint16Array((x.length + 1) * wide)
  for (let i = x.length - 1; i >= 0; i--)
    for (let j = y.length - 1; j >= 0; j--)
      shared[i * wide + j] =
        x[i] === y[j]
          ? shared[(i + 1) * wide + j + 1] + 1
          : Math.max(shared[(i + 1) * wide + j], shared[i * wide + j + 1])
  const found: OtherValue[] = []
  for (let i = 0, j = 0; i < x.length && j < y.length; ) {
    if (x[i] === y[j]) {
      const [one, other] = [a[i++], b[j++]]
      if (
        "value" in one &&
        "value" in other &&
        !isSameValue(one.value, other.value)
      )
        found.push({ mine: one.value, theirs: other.value })
    } else if (shared[(i + 1) * wide + j] >= shared[i * wide + j + 1]) i++
    else j++
  }
  return found
}
