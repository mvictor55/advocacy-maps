import type { BillSection } from "./text"

/**
 * What a section of a bill does to the law, read by fixed rules: which law it
 * changes, and the words it strikes and adds there. The rest is stock wording
 * ("Section 3A of chapter 23A of the General Laws, as appearing in the 2024
 * Official Edition, is hereby amended by striking out the words"), which two
 * unrelated sections can share nearly all of.
 */

/** A law that a section of a bill changes. */
export type Law = {
  /** "GL", or the year of an act: "Acts 2023", "Resolves 1965". */
  of: string
  /** "40A". Null for a new chapter: two bills can number the same one
   * differently. */
  chapter: string | null
  /** The sections of it, and none where the whole chapter is changed or the
   * section is new, which two bills can number differently too. */
  sections: string[]
  isNew?: true
}

/** What a section strikes and adds. */
export type Change = {
  law: Law
  /** The words it strikes and adds, in the order of the text. Empty where it
   * only repeals. */
  words: string
  /** Of those, the ones it strikes. */
  struck: string
  /** What it repeals or strikes out by name, without giving the words: "the
   * third paragraph". "" for the whole of the law it names. */
  strikes: string
}

const NUMBER = "\\d+[A-Z]*(?: ?(?:[½¼¾]|\\d\\/\\d)(?![\\d/]))?"
/** "is hereby amended", "are hereby further amended", "shall be amended". */
const AMENDS =
  /\b(?:(?:is|are|be)(?: and)?(?: (?:hereby|further|so|now))* ?(?:is |are )?(?:hereby )?(?:amended|repealed|stricken|struck|deleted|rescinded)|hereby (?:amended|repealed))\b/i
/** How far into a section the law it changes is named. */
const INTRO = 700

/** Where a law was printed, or what changed it last: "as most recently amended
 * by section 4 of chapter 98 of the acts of 2022". */
const AS_IT_STANDS = new RegExp(
  `,?\\s*\\b(?:as|and)(?: (?:so|most|recently|last|previously|further|first|both|hereby|thereby|is|it|was|originally|same))*(?: (?:appearing|appears|amended|inserted|added|established|enacted|created|rewritten))+(?: (?:in|by|under|pursuant to) (?:the \\d{4} official edition(?: of the general laws)?|(?:sections? ${NUMBER}(?:(?:,| and|, and| to) ${NUMBER})*,?(?: inclusive,?)? (?:of|to) )?(?:said )?(?:chapter \\d+[A-Z]*(?: of the (?:acts|resolves) of \\d{4})?|this act)|sections? ${NUMBER}))?,?`,
  "gi"
)

/** The sections a text names: "5", "5A and 5B", "5 to 8, inclusive". */
const list = (text: string): string[] => {
  const named = (text.match(new RegExp(NUMBER, "g")) ?? []).map(number =>
    number.replace(/ /g, "")
  )
  const [, from, to] = /(?:^|\D)(\d+) (?:to|through) (\d+)\b/i.exec(text) ?? []
  const between = Number(to) - Number(from)
  if (from && between > 1 && between < 200)
    named.push(
      ...Array.from({ length: between - 1 }, (_, i) =>
        String(Number(from) + i + 1)
      )
    )
  return Array.from(new Set(named))
}
const NUMBERS = `${NUMBER}(?:(?:,? (?:and|to|or|through)|,) ${NUMBER})*`

/** The law an intro names, going by the sections before it for "said chapter"
 * and "said section". */
function lawNamed(intro: string, before: Law | null): Law | null {
  const plain = intro.replace(AS_IT_STANDS, " ").replace(/\s+/g, " ")
  const chapter =
    /\b(said )?chapter (\d+[A-Z]*)\b(?: of the (?:special )?(acts|resolves) of (?:the year )?(\d{4}))?/i.exec(
      plain
    )
  const same = /\b(?:said|such|the same) chapter\b(?! \d)/i.test(plain)
  const saidSection =
    /\b(?:said|such|the same) sections?\b(?! \d)/i.test(plain) && !chapter
  const section = new RegExp(`\\bsections? (${NUMBERS})`, "i").exec(plain)
  let law: Pick<Law, "of" | "chapter"> | null = null
  if (chapter) {
    const [, , number, kind, year] = chapter
    law =
      kind && year
        ? {
            of: `${/acts/i.test(kind) ? "Acts" : "Resolves"} ${year}`,
            chapter: number
          }
        : // "Said chapter 23" can be one of an act, named before in full.
        before?.chapter === number && /\bsaid chapter/i.test(chapter[0])
        ? { of: before.of, chapter: number }
        : { of: "GL", chapter: number }
  } else if (
    before?.chapter &&
    (same || saidSection || /\bsaid section/i.test(plain))
  )
    law = { of: before.of, chapter: before.chapter }
  else if (/\bthe (?:massachusetts )?general laws\b/i.test(plain))
    return { of: "GL", chapter: null, sections: [] }
  if (!law) return null
  return {
    ...law,
    sections: section ? list(section[1]) : saidSection ? before!.sections : []
  }
}

/** "by striking out, in line 3, the words", "and inserting in place thereof
 * the following sentence:-": how a change is made, up to its words. */
const MAKES =
  /\b(?:by |and |or |are |is )?(?:hereby )?(?:further )?(?:amended )?(?:by )?(?:striking(?: out)?|strike(?: out)?|deleting|removing|replacing|inserting|insert|adding|substituting|re-?numbering|redesignating|re-?lettering)\b/i
/** The same inside what a section adds, where a second change begins. */
const MAKES_AGAIN =
  /(?:^|[\s(;,])(?:and )?(?:\(?[a-z0-9]{1,4}[).] ?)?(?:(?:is|are) (?:hereby )?(?:further )?amended )?(?:in [^“"”.;:]{1,80} )?by (?:striking|deleting|removing|replacing|inserting|adding|substituting)\b[^“".;:]{0,220}(?:[“"]|following\b[^“".;]{0,60}:|in place thereof)|\band (?:inserting|adding|replacing|substituting)\b[^“".;:]{0,160}(?:in (?:place|lieu) thereof|following\b)/i

/** Quoted words that only say where: "after the word “therein”", "the
 * definition of “Consumer”". */
const SAYS_WHERE =
  /\b(?:after|before|between|preceding|definitions?(?: of)?|titled|entitled|defined as)\b[^“"]*$/i
/** Where how a change is made ends, and its words begin: a quotation mark, or a
 * colon or a dash before what is written out. Or a full stop, with no words. */
const ENDS = /[“"]|:\s?[-–—]*\s?|[-–—]+\s?(?=[“"])|[.;](?=\s|$)/
/** What can stand between one quoted word and the next of the same list. */
const AND_ANOTHER = /^,? ?(?:and|or)? ?(?:the (?:words?|figures?|number) )?$/i

/** What comes after "is hereby amended", taken apart into the words it strikes
 * and adds and the parts of the law it strikes by name. */
export function struckAndAdded(
  after: string
): Pick<Change, "words" | "struck" | "strikes"> {
  const words: string[] = []
  const struck: string[] = []
  const strikes: string[] = []
  let left = after
  for (;;) {
    const makes = MAKES.exec(left)
    if (!makes) break
    left = left.slice(makes.index + makes[0].length)
    const striking = /strik|delet|remov|replac/i.test(makes[0])
    // How it is made runs up to a quotation mark, a colon or a full stop.
    for (;;) {
      const ends = ENDS.exec(left)
      const how = left.slice(0, ends?.index)
      // Another change begins before then: "striking out subsection (b) and
      // inserting in place thereof the following subsection:-".
      const next = MAKES.exec(how)
      if (next || !ends || /[.;]/.test(ends[0])) {
        if (striking) strikes.push(how.slice(0, next?.index))
        left = left.slice(next ? next.index : how.length + 1)
        break
      }
      left = left.slice(ends.index + ends[0].length)
      if (!/[“"]/.test(ends[0])) {
        const again = MAKES_AGAIN.exec(left)
        words.push(again ? left.slice(0, again.index) : left)
        left = again ? left.slice(again.index) : ""
        break
      }
      const closes = left.search(/[”"]/)
      const inside = closes < 0 ? left : left.slice(0, closes)
      left = closes < 0 ? "" : left.slice(closes + 1)
      if (SAYS_WHERE.test(how)) {
        if (striking) strikes.push(`${how}${inside}`)
      } else {
        words.push(inside)
        if (striking) struck.push(inside)
        // What comes after it only says where, unless it is one of a list.
        const more = /^([^“"]*)[“"]/.exec(left)?.[1]
        if (more === undefined || !AND_ANOTHER.test(more)) break
      }
    }
  }
  // A change with its words given says what it strikes by them.
  return {
    words: words.join(" ").trim(),
    struck: struck.join(" ").trim(),
    strikes:
      words.length > 0 ? "" : strikes.join("; ").replace(/\s+/g, " ").trim()
  }
}

const NEW_CHAPTER =
  /\b(?:inserting|adding)\b[^:“]{0,160}\bfollowing (?:\w+ )?(?:new )?chapters?\b/i
const NEW_SECTION =
  /\b(?:inserting|adding)\b[^:“]{0,160}\bfollowing (?:\w+ )?(?:new )?sections?\b|\b(?:inserting|adding) (?:an? |\d+ )?(?:new )?sections?\b|^[^:“]{0,160}:\s?[-–—]*\s?["“]?Section \d/i
/** "... is hereby amended in section 9 by striking out subsections (a)". */
const IN_SECTION = new RegExp(`^[^:“"]{0,160}?\\bsections? (${NUMBERS})`, "i")
const STRUCK_SECTIONS = new RegExp(
  `\\b(?:striking(?: out)?|deleting|repealing|replacing) (?:said )?sections? (${NUMBERS})`,
  "i"
)

/** What each section of a bill does to the law; null where it names none that
 * it changes. `said` is the law that "said chapter" means in the first one,
 * where it goes on from a text before it. */
export function changesOf(
  sections: BillSection[],
  said: Law | null = null
): (Change | null)[] {
  let before = said
  return sections.map(({ paragraphs }) => {
    // Some bills type two single marks for a quotation mark.
    const all = paragraphs.join(" ").replace(/''|``/g, '"')
    const amends = AMENDS.exec(all.slice(0, INTRO))
    if (!amends) return null
    const law = lawNamed(all.slice(0, amends.index), before)
    if (!law) return null
    let after = all.slice(amends.index + amends[0].length)
    before = law
    const repealed = !/amended/i.test(amends[0])
    const lead = after.slice(0, 400)
    if (repealed) after = ""
    let struckWhole = false
    if (!repealed && law.sections.length === 0) {
      const struck = STRUCK_SECTIONS.exec(lead)
      // "Chapter 5 is hereby amended by striking out section 3."
      if (struck) {
        law.sections = list(struck[1])
        struckWhole = true
      } else if (law.chapter === null || NEW_CHAPTER.test(lead))
        return {
          law: { of: law.of, chapter: null, sections: [], isNew: true },
          ...struckAndAdded(after)
        }
      else if (NEW_SECTION.test(lead)) law.isNew = true
      else {
        const named = IN_SECTION.exec(lead)
        if (named) law.sections = list(named[1])
      }
    }
    const change = struckAndAdded(after)
    return {
      law,
      ...change,
      // Striking out a whole section is repealing it.
      strikes: repealed
        ? partOf(all.slice(0, amends.index))
        : struckWhole
        ? ""
        : change.strikes
    }
  })
}

/** "Subsection (b) of section 5 of chapter 10" repeals a part of section 5. */
const partOf = (intro: string) =>
  /^(.*?)\b(?:of|in) (?:said )?section/i
    .exec(intro.replace(AS_IT_STANDS, " "))?.[1]
    ?.trim() ?? ""

/** Whether two sections change the same law. For a new section, the same
 * chapter is enough, and a new chapter has no number to go by. */
export function sameLaw(a: Law, b: Law): boolean {
  if (a.of !== b.of || a.chapter !== b.chapter) return false
  // The House can add what the Senate, which wrote later, finds there.
  if (a.isNew || b.isNew) return true
  return a.sections.length === 0 || b.sections.length === 0
    ? a.sections.length === b.sections.length
    : a.sections.some(section => b.sections.includes(section))
}
