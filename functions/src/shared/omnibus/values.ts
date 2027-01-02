/**
 * The dates, amounts, percentages and lengths of time in a bill's text. Two
 * sections that differ only in these make the same change with different
 * numbers, so they are blanks when words are compared, and listed as
 * differences after.
 */

const SMALL = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen"
]
const TENS = [
  "twenty",
  "thirty",
  "forty",
  "fifty",
  "sixty",
  "seventy",
  "eighty",
  "ninety"
]
const LARGE: Record<string, number> = {
  hundred: 100,
  thousand: 1_000,
  million: 1_000_000,
  billion: 1_000_000_000
}
const WORD = `(?:${[...SMALL, ...TENS, ...Object.keys(LARGE)].join("|")})`
/** "180", "2,500.50", "1/2", "one hundred and eighty", "5 million". */
const AMOUNT = `(?:\\d+(?:,\\d{3})*(?:\\.\\d+)?(?: ?(?:[½¼¾]|\\d/\\d))?(?: (?:hundred|thousand|million|billion))?|${WORD}(?:(?:-| and | )${WORD})*)`
const MONTH =
  "(?:January|February|March|April|May|June|July|August|September|October|November|December)"
const TIME =
  "(?:(?:calendar|business|working|consecutive|school|full|fiscal|taxable) )?(?:minute|hour|day|week|month|year)s?"

/** A number that says which part of a law, not how much: "section 5", "clause
 * (3)", "line 12", "42 U.S.C. 254b". */
const NAMES_A_PLACE =
  /\b(?:sections?|§+|chapters?|subsections?|paragraphs?|clauses?|subclauses?|items?|lines?|titles?|parts?|articles?|divisions?|schedules?|forms?|class|classes|type|tiers?|level|phase|CMR|U\.?S\.?C\.?|C\.?F\.?R\.?|No\.?|number|public law)(?: [\dA-Z./()½¼¾-]+,?(?: (?:and|or|to|through|of|inclusive))?)* ?\(?$/i

const VALUE = new RegExp(
  [
    `${MONTH} \\d{1,2}(?:st|nd|rd|th)?(?:,? \\d{4})?\\b`,
    `${MONTH},? \\d{4}\\b`,
    `\\$ ?\\d+(?:,\\d{3})*(?:\\.\\d+)?(?: (?:thousand|million|billion))?\\b`,
    `\\b${AMOUNT} dollars?\\b`,
    `\\b${AMOUNT}(?: ?%| ?per ?cent(?:um)?\\b)`,
    `\\b${AMOUNT}[- ]${TIME}\\b`,
    `\\b${AMOUNT}(?![\\w/])`
  ].join("|"),
  "gi"
)

/** "one hundred and eighty" as 180; NaN where it is no number. */
function amountOf(text: string): number {
  const figures = /^\$? ?([\d,]+(?:\.\d+)?)(?: ?(½|¼|¾|\d\/\d))?/.exec(text)
  const words = text.toLowerCase().match(/[a-z]+/g) ?? []
  if (figures) {
    const [over, under] = (figures[2] ?? "0/1").split("/").map(Number)
    const part = { "½": 0.5, "¼": 0.25, "¾": 0.75 }[figures[2]] ?? over / under
    const whole = Number(figures[1].replace(/,/g, "")) + part
    return words.reduce((sum, word) => sum * (LARGE[word] ?? 1), whole)
  }
  let [total, now, any] = [0, 0, false]
  for (const word of words) {
    const small = SMALL.indexOf(word)
    const tens = TENS.indexOf(word)
    if (small >= 0) now += small
    else if (tens >= 0) now += (tens + 2) * 10
    else if (word === "hundred") now = (now || 1) * 100
    else if (LARGE[word]) {
      total += (now || 1) * LARGE[word]
      now = 0
    } else if (word !== "and") break
    any = true
  }
  return any ? total + now : NaN
}

/** What a value comes to, the same however it is written: "180 days" and "one
 * hundred and eighty days", "$5,000,000" and "5 million dollars". */
export function valueOf(text: string): string {
  const plain = text.toLowerCase().replace(/\s+/g, " ").trim()
  if (new RegExp(`^${MONTH}`, "i").test(plain))
    return plain.replace(/(\d)(?:st|nd|rd|th)\b/, "$1").replace(/,/g, "")
  const unit = /\$|dollar/.test(plain)
    ? "$"
    : /%|per ?cent/.test(plain)
    ? "%"
    : /\b(minute|hour|day|week|month|year)s?$/.exec(plain)?.[1] ?? ""
  return `${amountOf(plain)}${unit}`
}

/** Whether two values come to the same. One can leave out what it is of: "501"
 * and "501%". */
export function isSameValue(a: string, b: string): boolean {
  const [x, y] = [valueOf(a), valueOf(b)]
  const bare = /^[\d.]+$/
  return (
    x === y ||
    ((bare.test(x) || bare.test(y)) && parseFloat(x) === parseFloat(y))
  )
}

/** A word of a text in lower case, or a value as the text has it. */
export type Token = { word: string } | { value: string }

/** A text as its words, with each value one blank. */
export function tokensOf(text: string): Token[] {
  const tokens: Token[] = []
  const words = (part: string) =>
    tokens.push(
      ...(part.toLowerCase().match(/[a-z0-9]+/g) ?? []).map(word => ({ word }))
    )
  let at = 0
  for (const found of Array.from(text.matchAll(VALUE))) {
    // "may 5 persons" is no day in May.
    const may = /^may /.exec(found[0])?.[0].length ?? 0
    const from = (found.index ?? 0) + may
    const value = found[0].slice(may)
    // "one" alone is a word: "one of whom".
    const before = text.slice(Math.max(0, from - 60), from)
    if (
      /^one$/i.test(value) ||
      /[\d.,(-]$/.test(before) ||
      (!/[$%a-z]/i.test(value) && NAMES_A_PLACE.test(before))
    )
      continue
    words(text.slice(at, from))
    tokens.push({ value })
    at = from + value.length
  }
  words(text.slice(at))
  return tokens
}
