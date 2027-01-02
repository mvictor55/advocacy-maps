/**
 * An amendment's text, read by fixed rules: what it says of itself, and what it
 * asks to change. The instruction ("moves to amend the bill by inserting after
 * section 133 the following 2 sections:-") is left out of what is compared.
 */

const ENTITIES: Record<string, string> = {
  nbsp: " ",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  ldquo: "“",
  rdquo: "”",
  lsquo: "‘",
  rsquo: "’",
  sect: "§",
  frac12: "½",
  frac14: "¼",
  frac34: "¾",
  ndash: "–",
  mdash: "—"
}
const decode = (html: string) =>
  html.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) => {
    const code = hex ? parseInt(hex, 16) : Number(dec)
    return name ? ENTITIES[name] ?? all : String.fromCodePoint(code)
  })
const tidy = (text: string) => text.replace(/\s+/g, " ").trim()

/** What the Legislature's website shows of an amendment. */
export type AmendmentPage = {
  title: string
  /** 1 for "S3178-428-R1", its first rewriting. */
  redraft: number | null
  withdrawn: boolean
  /** Its paragraphs, without the headings and who signed on later. */
  paragraphs: string[]
}

/** Reads the website's page for one amendment: the feed has nothing for those
 * withdrawn in the Senate. Null where it isn't one. */
export function readPage(html: string): AmendmentPage | null {
  const heading = /<title>([^<]*)<\/title>/i.exec(html)?.[1] ?? ""
  if (!/amendment/i.test(heading)) return null
  const all = html
    .slice(html.search(/<body/i))
    .split(/<\/p>|<br[^>]*>|<\/tr>/i)
    .map(part => tidy(decode(part.replace(/<[^>]*>/g, ""))))
    .filter(Boolean)
  const id = /^Amendment ID: \S+?(?:-R(\d+))?$/i
  const names =
    /^(?:(?:\d+\w* )?(?:re-?draft|further|consolidated) )*amendment (?:#|id|")?\S+(?: to [HS]\.?\d+)?(?: - .*)?$/i
  let at = 0
  let redraft: number | null = null
  while (at < all.length && (id.test(all[at]) || names.test(all[at]))) {
    const found = id.exec(all[at])?.[1]
    if (found) redraft = Number(found)
    at++
  }
  const signed = all.findIndex(line => /^additional co-?sponsor/i.test(line))
  return {
    title: all[at] ?? "",
    redraft,
    withdrawn: /withdrawn/i.test(heading),
    paragraphs: all.slice(at + 1, signed < 0 ? undefined : signed)
  }
}

/** A text's paragraphs, without spaces that say nothing. */
export const paragraphsIn = (text: string): string[] =>
  text
    .split(/\r\n|\r|\n/)
    .map(tidy)
    .filter(Boolean)

/** What a heading of a consolidated amendment lists: "Amendments: 25, 71". */
const LISTS = /^Amendments?(?: numbers?)? ?: ?(?=\d)/i

/** The numbers of the amendments that a consolidated one lists at its top. */
export function listedIn(text: string): string[] {
  const line = paragraphsIn(text).find(one => LISTS.test(one))
  return line?.replace(LISTS, "").match(/\d+/g) ?? []
}

/** What a section of a bill is called before it has its number: "SECTION XX.",
 * "SECTION __.", "SECTION 134A.", "SECTION 40 1/4.", "SECTION [ ].". */
const LABEL =
  "(\\d+[A-Z]*(?: ?(?:[½¼¾]|\\d{1,2}\\/\\d{1,2}))?|[XYZN?#_*•…–-]+(?:[A-Z\\d]{0,2})|[A-Z]{1,4}(?:[-.]?\\d{1,2})?|\\[[^\\]]{0,6}\\])"
const MARK = new RegExp(
  `(^|[\\s:–—-])["“”']{0,2}\\s?SECTIONS? ?${LABEL} ?["”]?(?:[.:;,]+|(?=\\s|$))`,
  "g"
)

/** Where an instruction begins. */
const INSTRUCTS = new RegExp(
  [
    // "Ms. Rausch and Mr. Eldridge move that the proposed new text be amended"
    "^.{0,1500}?\\bmoves?\\b.{0,80}?\\b(?:amend(?:ed)?|bill|text)\\b",
    '^[;.”"]?\\s?(?:and )?(?:to )?further(?: to)? amend(?:s|ing)?\\b',
    '^[;.”"]?\\s?(?:and )?(?:be )?(?:further )?(?:amended )?(?:by|in (?:said )?(?:section|line|item)s?\\b.{0,160}?,? ?by) (?:inserting|adding|striking|deleting|replacing|substituting|removing)\\b'
  ].join("|"),
  "i"
)

/** One thing an amendment asks for. */
export type Part = {
  /** The instruction, as it is written. */
  says: string
  /** The sections of the bill it writes, with the numbers it gives them. Empty
   * where it edits words inside one. */
  sections: { label: string; text: string }[]
  /** For an edit: which section of the bill, and what comes after the
   * instruction begins. */
  edits: { section: string | null; text: string } | null
}

const SECTION_OF_BILL = new RegExp(
  "\\b(?:in|of|to|after|strik\\w+(?: out)?|delet\\w+) (?:said |proposed )?section (\\d+[A-Z]*(?: ?(?:[½¼¾]|\\d{1,2}\\/\\d{1,2}))?)(?! of)\\b",
  "i"
)

/** The sections a stretch of text writes, by their marks. */
function sectionsIn(text: string) {
  const marks = Array.from(text.matchAll(MARK))
  return {
    before: text.slice(0, marks[0]?.index ?? text.length),
    sections: marks.map((mark, i) => ({
      label: tidy(mark[2]),
      text: text
        .slice((mark.index ?? 0) + mark[0].length, marks[i + 1]?.index)
        .trim()
    }))
  }
}

/** Whether an amendment is a whole new text for the bill: it begins with its
 * own first section, and not with an instruction. */
export function isWholeText(text: string): boolean {
  const start = paragraphsIn(text.slice(0, 4000)).join("\n")
  const mark = sectionsIn(start)
  return (
    /^1$/.test(mark.sections[0]?.label ?? "") &&
    !INSTRUCTS.test(mark.before.slice(0, 1700))
  )
}

/** Takes an amendment apart into what it asks for, one thing at a time. */
export function partsOf(text: string): Part[] {
  const blocks: string[][] = []
  for (const paragraph of paragraphsIn(text)) {
    const inSections =
      blocks.length > 0 &&
      sectionsIn(blocks[blocks.length - 1].join("\n")).sections.length > 0
    // Inside a section, "by striking out" can begin a paragraph of its own.
    const begins =
      INSTRUCTS.test(paragraph.slice(0, 1700)) &&
      !(inSections && !/\bfurther(?: to)? amend|\bmoves?\b/i.test(paragraph))
    if (begins || blocks.length === 0) blocks.push([paragraph])
    else blocks[blocks.length - 1].push(paragraph)
  }
  return blocks.flatMap((block): Part[] => {
    const whole = block.join("\n")
    const { before, sections } = sectionsIn(whole)
    if (sections.length > 0)
      return [{ says: tidy(before), sections, edits: null }]
    if (!INSTRUCTS.test(whole.slice(0, 1700))) return []
    return [
      {
        says: tidy(whole.slice(0, 400)),
        sections: [],
        edits: {
          section: SECTION_OF_BILL.exec(whole)?.[1] ?? null,
          text: whole
        }
      }
    ]
  })
}
