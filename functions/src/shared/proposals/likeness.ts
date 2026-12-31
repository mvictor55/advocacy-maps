/**
 * How much of two bills' texts is the same: the one measure MAPLE goes by to
 * say that two bills are one proposal (group.ts).
 *
 * 1. "As appearing in the 2024 Official Edition" is taken out, whatever the
 *    year and with or without "so". It says which printing of the laws a bill
 *    amends, and two copies of one bill often differ in nothing else.
 * 2. The text is put in lower case and split into words of letters and
 *    numbers.
 * 3. The score is 2 × (the words the two share in the same order: their
 *    longest common subsequence) ÷ (the words of both).
 */

/** Two bills are one proposal from this score up. */
export const SAME_FROM = 0.95

const EDITION =
  /,?\s*\bas\s+(?:so\s+)?appearing\s+in\s+the\s+\d{4}\s+official\s+edition\b\s*,?/gi

export const wordsOfText = (text: string): string[] =>
  text
    .replace(EDITION, " ")
    .toLowerCase()
    .match(/[a-z0-9]+/g) ?? []

/** A bill's words as numbers, one for each different word, which compare
 * faster. `ids` is shared by all the bills to be compared. */
export const numbered = (
  words: string[],
  ids: Map<string, number>
): Int32Array =>
  Int32Array.from(words, word => {
    let id = ids.get(word)
    if (id === undefined) ids.set(word, (id = ids.size))
    return id
  })

/** The length of the longest common subsequence of two texts: exact, thirty
 * two words at a time (Crochemore and others, 2001). */
export function sharedInOrder(a: Int32Array, b: Int32Array): number {
  // What the two begin and end with is shared, and need not be looked at.
  let start = 0
  let [endA, endB] = [a.length, b.length]
  while (start < endA && start < endB && a[start] === b[start]) start++
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--
    endB--
  }
  const same = start + a.length - endA
  if (endA === start || endB === start) return same
  const width = Math.ceil((endA - start) / 32)
  const at = new Map<number, Uint32Array>()
  for (let i = start; i < endA; i++) {
    let bits = at.get(a[i])
    if (!bits) at.set(a[i], (bits = new Uint32Array(width)))
    bits[(i - start) >> 5] |= 1 << ((i - start) & 31)
  }
  const row = new Uint32Array(width).fill(0xffffffff)
  for (let j = start; j < endB; j++) {
    const bits = at.get(b[j])
    if (!bits) continue
    let carry = 0
    for (let w = 0; w < width; w++) {
      const was = row[w]
      const sum = was + ((was & bits[w]) >>> 0) + carry
      carry = sum > 0xffffffff ? 1 : 0
      row[w] = (sum | (was & ~bits[w])) >>> 0
    }
  }
  let shared = 0
  for (let i = 0; i < endA - start; i++)
    if (!((row[i >> 5] >>> (i & 31)) & 1)) shared++
  return same + shared
}

/** The score of two texts, from 0 to 1. Two empty texts have nothing in
 * common. */
export const likeness = (a: Int32Array, b: Int32Array): number =>
  a.length + b.length === 0
    ? 0
    : (2 * sharedInOrder(a, b)) / (a.length + b.length)

/** The words of a text counted, for `mostAlike`. */
export const countWords = (words: Int32Array): Map<number, number> => {
  const counts = new Map<number, number>()
  for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1)
  return counts
}

/**
 * The highest score two texts could have, from the words each has in any
 * order. It is never below the exact score, so a pair it puts under the line
 * can be passed over without comparing the two.
 */
export function mostAlike(
  a: ReadonlyMap<number, number>,
  b: ReadonlyMap<number, number>,
  length: number
): number {
  const [few, many] = a.size < b.size ? [a, b] : [b, a]
  let shared = 0
  for (const [word, count] of few)
    shared += Math.min(count, many.get(word) ?? 0)
  return length === 0 ? 0 : (2 * shared) / length
}

/**
 * Every two of some texts that score `from` or more, each with its score. All
 * of a session's 8,400 bills are compared in under half a minute: most pairs
 * are ruled out by their lengths, and most of the rest by the words they have
 * (`mostAlike`). Only what those two rule out is not compared, so no match is
 * missed.
 */
export function closeTexts(
  texts: readonly { id: string; text: string }[],
  from = SAME_FROM
): [a: string, b: string, score: number][] {
  const ids = new Map<string, number>()
  const read = texts
    .map(({ id, text }) => {
      const words = numbered(wordsOfText(text), ids)
      return { id, words, counts: countWords(words) }
    })
    .filter(({ words }) => words.length > 0)
    .sort((a, b) => a.words.length - b.words.length)
  const close: [string, string, number][] = []
  read.forEach((a, i) => {
    for (let j = i + 1; j < read.length; j++) {
      const b = read[j]
      const length = a.words.length + b.words.length
      // The rest are longer still.
      if ((2 * a.words.length) / length < from) break
      if (mostAlike(a.counts, b.counts, length) < from) continue
      const score = likeness(a.words, b.words)
      if (score >= from) close.push([a.id, b.id, score])
    }
  })
  return close
}
