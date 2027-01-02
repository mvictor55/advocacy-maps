/**
 * A bill's text, made ready to set beside another's: its paragraphs and its
 * numbered sections, without the line numbers of a printed page.
 */

export type BillSection = {
  /** As the bill numbers it: "42", "120A". "" for a text with none. */
  number: string
  paragraphs: string[]
}

/** The least numbered lines that make a text a printed page's: a budget's own
 * lines can begin with a few numbers in order. Where a number is run into its
 * line's first word ("2hereby"), two lines are enough. */
const PRINTED_LINES = 20
const RUN_INTO_WORDS = 2
/** The most numbers in a row that a page can have lost, and still be read. */
const LOST = 3

/**
 * A text's paragraphs. Some of the Legislature's texts are read off a printed
 * page: each line begins with its number, run into the first word unless the
 * line opens a paragraph, and the lines break where the page did.
 */
export function paragraphsOf(text: string): string[] {
  const lines = text.split(/\r?\n/)
  const printed: string[] = []
  let next = 1
  let numbered = 0
  let runIn = 0
  for (const line of lines) {
    const number = /^\d+/.exec(line)?.[0] ?? ""
    const rest = line.slice(number.length)
    const intoWord = /^(?!(?:st|nd|rd|th)\b)["“(]?[a-z]{2}/i.test(rest)
    // The number can run into another that the line begins with: "202024".
    const at = line.startsWith(String(next))
      ? next
      : intoWord && Number(number) > next && Number(number) <= next + LOST
      ? Number(number)
      : null
    if (at === null) {
      // A page's heading, or a line the page did not number.
      if (next > 1) printed.push(line)
      continue
    }
    const words = line.slice(String(at).length)
    next = at + 1
    numbered++
    if (intoWord) runIn++
    const last = printed.length - 1
    if (last < 0 || /^\s/.test(words) || printed[last] === "")
      printed.push(words)
    else printed[last] += ` ${words}`
  }
  return (
    numbered >= PRINTED_LINES || runIn >= RUN_INTO_WORDS ? printed : lines
  )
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
