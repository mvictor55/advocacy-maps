import { legislativeSynonymItems } from "../../functions/src/search/synonyms"

/**
 * The words of a search for proposals: the small words left out, and the
 * words that mean the same looked for too.
 *
 * What means the same is the bill search's own list
 * (functions/src/search/synonyms.ts), read here rather than left to the
 * search server, so that the search across the issues, the issues it names
 * and the list on an issue's page all agree, and a pair added to the list
 * is found here as soon as it is added.
 */

/** Words too common to find a proposal by. */
const SMALL_WORDS = new Set(
  "a an and are as at be by for from in is it of on or that the this to with".split(
    " "
  )
)

/** How many searches one question becomes at most: its own words, and the
 * same with a word or phrase swapped for each that means the same. The
 * list's longest entry, for "cars", has seven others. */
const SEARCHES = 8

/** A word or phrase the list knows, and what else to look for in its place.
 * An entry with a root is looked up by its root alone; the members of one
 * without stand for each other. */
const SWAPS = legislativeSynonymItems.flatMap(({ root, synonyms }) =>
  (root ? [root] : synonyms).map(from => ({
    from: from.split(" "),
    to: synonyms.filter(to => to !== from).map(to => to.split(" "))
  }))
)

/** The words typed, lowercased, without the punctuation around them. */
export const typedWords = (text: string) =>
  text
    .toLowerCase()
    .split(/\s+/)
    .map(word => word.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ""))
    .filter(Boolean)

/** Some words without the small ones. A letter on its own is small too,
 * unless a number follows it, as in "H 100". */
export const withoutSmallWords = (words: string[]) =>
  words.filter(
    (word, i) =>
      !SMALL_WORDS.has(word) &&
      (word.length > 1 || /\d/.test(word) || /^\d/.test(words[i + 1] ?? ""))
  )

/**
 * Some words again, once for each word or phrase among them that the list
 * knows and each thing that means the same: "gun laws" is also "firearms
 * laws" and "firearm laws". A phrase is swapped whole, and a word inside a
 * phrase the list knows is left alone ("child care" is "childcare", and not
 * also "kids care").
 */
export function sameMeaning(words: string[]): string[][] {
  const found = SWAPS.flatMap(swap =>
    words.flatMap((_, at) =>
      swap.from.every((word, i) => words[at + i] === word)
        ? [{ at, end: at + swap.from.length, to: swap.to }]
        : []
    )
  )
  const inside = (a: (typeof found)[number], b: (typeof found)[number]) =>
    a.at >= b.at && a.end <= b.end && a.end - a.at < b.end - b.at
  return found
    .filter(one => !found.some(other => inside(one, other)))
    .flatMap(({ at, end, to }) =>
      to.map(phrase => [...words.slice(0, at), ...phrase, ...words.slice(end)])
    )
}

/**
 * What to look for, for what was typed: its own words first, then the same
 * with the words that mean the same, each without its small words. Nothing
 * where every word typed is a small one. A question with a "quoted phrase"
 * is looked for as it was typed.
 */
export function searchesFor(text: string): string[] {
  if (text.includes('"')) return [text.trim()].filter(Boolean)
  const words = typedWords(text)
  const searches = [words, ...sameMeaning(words)]
    .map(list => withoutSmallWords(list).join(" "))
    .filter(Boolean)
  return Array.from(new Set(searches)).slice(0, SEARCHES)
}

/** Whether a text has every word of one of the searches, each at the start
 * of a word. */
export function hasWords(text: string, searches: string[]) {
  const own = text.toLowerCase().split(/[^a-z0-9]+/)
  return searches.some(search => {
    const words = search.split(/[^a-z0-9]+/).filter(Boolean)
    return (
      words.length > 0 && words.every(word => own.some(w => w.startsWith(word)))
    )
  })
}
