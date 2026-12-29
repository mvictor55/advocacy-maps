/**
 * A bill's text, made ready to set beside another's: its paragraphs, its
 * numbered sections, and the places in the law each section changes.
 */

export type BillSection = {
  /** As the bill numbers it: "42", "120A". "" for a text with none. */
  number: string
  paragraphs: string[]
}

/** The least numbered lines that make a text a printed page's: a budget's own
 * lines can begin with a few numbers in order. */
const PRINTED_LINES = 20

/**
 * A text's paragraphs. Some of the Legislature's texts are read off a printed
 * page: each line begins with its number, run into the first word unless the
 * line opens a paragraph, and the lines break where the page did.
 */
export function paragraphsOf(text: string): string[] {
  const lines = text.split(/\r?\n/)
  const printed: string[] = []
  let next = 1
  for (const line of lines) {
    if (!line.startsWith(String(next))) {
      // A page's heading, or a line the page did not number.
      if (next > 1) printed.push(line)
      continue
    }
    const rest = line.slice(String(next).length)
    next++
    const last = printed.length - 1
    if (last < 0 || /^\s/.test(rest) || printed[last] === "") printed.push(rest)
    else printed[last] += ` ${rest}`
  }
  return (next > PRINTED_LINES ? printed : lines)
    .map(paragraph => paragraph.replace(/\s+/g, " ").trim())
    .filter(Boolean)
}

/** A bill's section opens with its number in capitals ("SECTION 133 1/2."); a
 * section of the law, quoted inside a bill, is "Section 5." */
const OPENS = /(?:^|\s)SECTIONS? (\d+[A-Z]*(?: ?\d\/\d)?)\.?(?=\s|$)/g

/** A bill's sections, in order. What comes before the first is left out. */
export function billSections(text: string): BillSection[] {
  const sections: BillSection[] = []
  const paragraphs = paragraphsOf(text)
  for (const paragraph of paragraphs) {
    let at = 0
    let number: string | null = null
    const put = (to: number) => {
      const words = paragraph.slice(at, to).trim()
      if (number !== null) sections.push({ number, paragraphs: [] })
      if (words && sections.length > 0)
        sections[sections.length - 1].paragraphs.push(words)
    }
    for (const mark of Array.from(paragraph.matchAll(OPENS))) {
      put(mark.index ?? 0)
      number = mark[1]
      at = (mark.index ?? 0) + mark[0].length
    }
    put(paragraph.length)
  }
  return sections.length > 0 ? sections : [{ number: "", paragraphs }]
}

/** What a section would put into the law, without the words that say where: "...
 * is hereby amended by adding the following section:-". */
export function bodyOf({ paragraphs }: BillSection): string {
  const all = paragraphs.join("\n")
  const lead = /:\s?[-–—]+/.exec(all.slice(0, 900))
  return lead ? all.slice(lead.index + lead[0].length).trim() : all
}

/** A place in the General Laws: a chapter, and a section of it where the bill
 * names one. `isNew` for a section the bill writes: two bills can give new
 * sections one number and have nothing else in common. */
export type LawPlace = {
  chapter: string
  section: string | null
  isNew?: true
}

const NUMBER = "\\d+[A-Z]*(?: ?(?:[½¼¾]|\\d/\\d))?"
const AMENDS = /\b(?:is|are) hereby (?:further )?(?:amended|repealed)/i
const NEW_SECTION = new RegExp(`^[“"]?Section (${NUMBER})\\.`)

/**
 * The places in the General Laws each section of a bill changes: the ones its
 * first words name ("Section 9 of chapter 40A ... is hereby amended"), and any
 * new section it writes in. "Said chapter 40A" and "said section 9" are read
 * from the section before.
 */
export function lawPlaces(sections: BillSection[]): LawPlace[][] {
  let chapter: string | null = null
  let section: string | null = null
  return sections.map(({ paragraphs }) => {
    const all = paragraphs.join(" ")
    const amends = AMENDS.exec(all)
    if (!amends || amends.index > 600) {
      chapter = null
      section = null
      return []
    }
    const lead = all.slice(0, amends.index)
    const named = /\bchapter (\d+[A-Z]*)\b(?! of the (?:acts|resolves))/i.exec(
      lead
    )
    if (named) chapter = named[1]
    else if (!/\bsaid (?:chapter|section)/i.test(lead)) chapter = null
    if (!chapter) return []
    const own = new RegExp(`\\bsections? (${NUMBER})`, "i").exec(lead)
    section = own ? own[1] : /\bsaid section\b/i.test(lead) ? section : null
    const places = new Set<string>()
    const added = new Set<string>()
    if (section) places.add(section)
    // "is hereby amended by striking out section 9", said of a chapter.
    if (!section) {
      const struck = new RegExp(
        `striking out sections? (${NUMBER})(?:(?: and| to|,) (${NUMBER}))?`,
        "i"
      ).exec(all.slice(amends.index, amends.index + 200))
      for (const n of struck?.slice(1) ?? []) if (n) places.add(n)
      for (const paragraph of paragraphs) {
        const written = NEW_SECTION.exec(paragraph)
        if (written && !places.has(written[1])) added.add(written[1])
      }
    }
    const of = chapter
    const found: LawPlace[] = [
      ...Array.from(places, section => ({ chapter: of, section })),
      ...Array.from(added, section => ({
        chapter: of,
        section,
        isNew: true as const
      }))
    ]
    return found.length > 0 ? found : [{ chapter: of, section: null }]
  })
}
