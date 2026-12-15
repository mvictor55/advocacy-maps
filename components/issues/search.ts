/**
 * Search over what was said at a hearing: the words of a question, and
 * finding and marking them in a transcript's paragraphs.
 */

/** The words and "quoted phrases" of a question, lowercased; at most eight.
 * A single letter is dropped unless it is a digit. */
export function searchTerms(query: string) {
  const terms: string[] = []
  query.toLowerCase().replace(/"([^"]+)"|(\S+)/g, (_, phrase, word) => {
    const term = ((phrase ?? word ?? "") as string).trim()
    if (term.length > 1 || /\d/.test(term)) terms.push(term)
    return ""
  })
  return terms.slice(0, 8)
}

/** Whether a paragraph has every term. */
export const matches = (text: string, terms: string[]) => {
  const hay = text.toLowerCase()
  return terms.length > 0 && terms.every(t => hay.includes(t))
}

/** A stretch of a paragraph, and whether it is one of the terms. */
export type Marked = { text: string; hit: boolean }

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/** A paragraph cut at each place a term appears. */
export function markTerms(text: string, terms: string[]): Marked[] {
  if (!terms.length) return [{ text, hit: false }]
  const pattern = new RegExp(
    `(${[...terms]
      .sort((a, b) => b.length - a.length)
      .map(escape)
      .join("|")})`,
    "gi"
  )
  return text
    .split(pattern)
    .map((part, i) => ({ text: part, hit: i % 2 === 1 }))
    .filter(part => part.text)
}

/** A long paragraph shown as the stretch around its first match, cut at
 * whole words. */
export function snippet(text: string, terms: string[], width = 340) {
  if (text.length <= width) return text
  const lower = text.toLowerCase()
  const first = Math.min(
    ...terms.map(t => lower.indexOf(t)).filter(i => i >= 0),
    text.length
  )
  let from = Math.max(0, first - 130)
  let to = Math.min(text.length, first + width - 130)
  if (from > 0) from = text.indexOf(" ", from) + 1
  if (to < text.length) to = text.lastIndexOf(" ", to)
  return `${from > 0 ? "… " : ""}${text.slice(from, to)}${
    to < text.length ? " …" : ""
  }`
}
