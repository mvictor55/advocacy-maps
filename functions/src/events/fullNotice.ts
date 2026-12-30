import { noticeText } from "../testimonyEmails/notice"

const ENTITIES: Record<string, string> = {
  "&ensp;": " ",
  "&emsp;": " ",
  "&ndash;": "–",
  "&mdash;": "—",
  "&ldquo;": "“",
  "&rdquo;": "”",
  "&lsquo;": "‘",
  "&rsquo;": "’",
  "&bull;": "•",
  "&middot;": "·"
}

/** The accented letters of names: "&aacute;". */
const ACCENTED = /&([a-z])(acute|grave|circ|tilde|uml|cedil);/gi
const MARKS: Record<string, string> = {
  acute: "\u0301",
  grave: "\u0300",
  circ: "\u0302",
  tilde: "\u0303",
  uml: "\u0308",
  cedil: "\u0327"
}

const decode = (html: string) =>
  html
    .replace(/&[a-z]+;/g, name => ENTITIES[name] ?? name)
    .replace(ACCENTED, (_, letter, mark) =>
      (letter + MARKS[mark.toLowerCase()]).normalize("NFC")
    )
    .replace(/&#(x[\da-f]+|\d+);/gi, (_, code) =>
      String.fromCodePoint(
        /^x/i.test(code) ? parseInt(code.slice(1), 16) : Number(code)
      )
    )

/**
 * The whole notice of a hearing, as text, from its page on the Legislature's
 * site: a paragraph or list item to a line. The API gives only the notice's
 * first words, most often the topic (`content.Description`). Undefined where
 * the page isn't laid out as expected, and empty where it has no notice.
 *
 * It reads the page as text because the job that copies hearings has little
 * memory, and a parsed page takes a lot of it.
 */
export function fullNotice(page: string): string | undefined {
  const found = page.match(/\beventDescription\b[^>]*>([\s\S]*?)<\/dd>/)
  return found ? noticeText(decode(found[1])) : undefined
}
