import { readdirSync, readFileSync } from "fs"
import { join } from "path"
import { MANY, OTHER_PART, SortedPlace, titleMark } from "."

/**
 * Reads the lists of sorted bills, and makes from them the two files the site
 * reads (index.ts). For a script and the tests: nothing on the site or the
 * server loads the lists themselves.
 */

/** A bill on a list; the place is null for one that covers many subjects. */
export type ListedBill = {
  id: string
  title: string
  place: SortedPlace | null
}

const linesOf = (text: string) =>
  text
    .split("\n")
    .map(line => line.trim())
    .filter(line => line && !line.startsWith("#"))

const LINE = /^([HS]D?\d+)\s+(\d+|other)\s+(\S.*)$/
const MANY_LINE = /^([HS]D?\d+)()\s+(\S.*)$/

/** Reads a list. A line it can't read is an error, so that a slip of the hand
 * is found by the tests and not by a reader. */
export const readList = (issue: string, text: string): ListedBill[] =>
  linesOf(text).map(line => {
    const [, id, part, title] =
      (issue === MANY ? MANY_LINE : LINE).exec(line) ?? []
    if (!id) throw Error(`Can't read this line of sorted bills: ${line}`)
    return {
      id,
      title,
      place:
        issue === MANY
          ? null
          : { issue, part: part === "other" ? OTHER_PART : Number(part) }
    }
  })

const folder = (court: number) => join(__dirname, String(court))

/** What was one proposal when the session's bills were sorted, by its
 * numbers. */
export const readProposals = (court: number): string[][] =>
  linesOf(readFileSync(join(folder(court), "proposals.txt"), "utf8")).map(
    line => line.split(/\s+/)
  )

/** Every bill on a session's lists. */
export const readLists = (court: number): ListedBill[] =>
  readdirSync(folder(court))
    .filter(name => name.endsWith(".txt") && name !== "proposals.txt")
    .sort()
    .flatMap(name =>
      readList(
        name.replace(/\.txt$/, ""),
        readFileSync(join(folder(court), name), "utf8")
      )
    )

/** The sessions with lists. */
export const listedCourts = () =>
  readdirSync(__dirname)
    .filter(name => /^\d+$/.test(name))
    .map(Number)

const keyOf = (place: SortedPlace | null) =>
  place ? `${place.issue} ${place.part}` : MANY

const write = (under: Map<string, string[]>) =>
  [...under].map(([key, items]) => `${key} ${items.join(" ")}`).join("\n")

/** The text of numbers.ts and of titles.ts. */
export function indexOf(bills: ListedBill[]) {
  const numbers = new Map<string, string[]>()
  const byMark = new Map<string, Set<string>>()
  for (const { id, title, place } of bills) {
    const key = keyOf(place)
    numbers.set(key, [...(numbers.get(key) ?? []), id])
    const mark = titleMark(title)
    if (mark) byMark.set(mark, (byMark.get(mark) ?? new Set()).add(key))
  }
  const titles = new Map<string, string[]>()
  // A budget's title is no guide to where a bill belongs.
  for (const [mark, [key, ...others]] of byMark)
    if (others.length === 0 && key !== MANY)
      titles.set(key, [...(titles.get(key) ?? []), mark])
  return { numbers: file(write(numbers)), titles: file(write(titles)) }
}

const file = (text: string) =>
  `// Written by yarn index-sorted-bills from the lists beside it. Don't edit it.
// prettier-ignore
export default \`${text}\`
`
