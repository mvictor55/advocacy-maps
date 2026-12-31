import { readdirSync, readFileSync } from "fs"
import { join } from "path"
import {
  CHECKED,
  MANY,
  mergePlaces,
  OTHER_PART,
  PERSON,
  SortedPlace,
  titleMark
} from "."

/**
 * Reads the lists of sorted bills, and makes from them the two files the site
 * reads (index.ts). For a script and the tests: nothing on the site or the
 * server loads the lists themselves.
 */

/** A line of a list. A bill has one for each of its places. One of a kind that
 * has no sub-issue has no place, and says which kind. */
export type ListedBill = {
  id: string
  title: string
  place: ListedPlace | null
  kind?: Kind
}

const KINDS = [MANY, PERSON] as const
type Kind = (typeof KINDS)[number]

export type ListedPlace = SortedPlace & {
  /** Whether AI picked it and was unsure. For the people who check, and in
   * nothing the site reads. */
  unsure?: true
}

const linesOf = (text: string) =>
  text
    .split("\n")
    .map(line => line.trim())
    .filter(line => line && !line.startsWith("#"))

const LINE = /^([HS]D?\d+)\s+(\d+|other)(\??)(\*?)\s+(\S.*)$/
const KIND_LINE = /^([HS]D?\d+)()()()\s+(\S.*)$/

/** Reads a list. A line it can't read is an error, so that a slip of the hand
 * is found by the tests and not by a reader. */
export const readList = (issue: string, text: string): ListedBill[] => {
  const kind = KINDS.find(each => each === issue)
  return linesOf(text).map(line => {
    const [, id, part, unsure, checked, title] =
      (kind ? KIND_LINE : LINE).exec(line) ?? []
    if (!id) throw Error(`Can't read this line of sorted bills: ${line}`)
    if (kind) return { id, title, place: null, kind }
    return {
      id,
      title,
      place: {
        issue,
        part: part === "other" ? OTHER_PART : Number(part),
        ...(unsure && { unsure: true as const }),
        ...(checked && { checked: true as const })
      }
    }
  })
}

const folder = (court: number) => join(__dirname, String(court))

/** Every bill there was to sort when the session's were. */
export const readToSort = (court: number): string[] =>
  linesOf(readFileSync(join(folder(court), "proposals.txt"), "utf8")).flatMap(
    line => line.split(/\s+/)
  )

/** Every line of a session's lists. */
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

const keyOf = ({ issue, part }: SortedPlace) => `${issue} ${part}`

const write = (under: Map<string, string[]>) =>
  [...under].map(([key, items]) => `${key} ${items.join(" ")}`).join("\n")

const push = (under: Map<string, string[]>, key: string, item: string) => {
  const own = under.get(key)
  if (own) own.push(item)
  else under.set(key, [item])
}

/** Every place of each bill on the lists. Bills with the same text are one
 * proposal, and have the places of all of them. */
export function placesOnLists(
  bills: ListedBill[],
  proposalOf: (id: string) => readonly string[]
): Map<string, SortedPlace[]> {
  const listed = new Map<string, SortedPlace[]>()
  for (const { id, place } of bills)
    listed.set(id, [...(listed.get(id) ?? []), ...(place ? [place] : [])])
  const all = new Set([...listed.keys()].flatMap(id => [id, ...proposalOf(id)]))
  return new Map(
    [...all].map(id => [
      id,
      mergePlaces([id, ...proposalOf(id)].map(other => listed.get(other) ?? []))
    ])
  )
}

/** The text of numbers.ts and of titles.ts. */
export function indexOf(
  bills: ListedBill[],
  /** Every bill with the same text as one, itself among them. */
  proposalOf: (id: string) => readonly string[] = id => [id]
) {
  const places = placesOnLists(bills, proposalOf)
  const numbers = new Map<string, string[]>()
  // A bill of a kind that has no sub-issue, with all of the same text.
  const kinds = new Map(
    bills.flatMap(({ id, kind }) =>
      kind ? [id, ...proposalOf(id)].map(each => [each, kind] as const) : []
    )
  )
  const byMark = new Map<string, Set<string>>()
  const titleOf = new Map(bills.map(({ id, title }) => [id, title]))
  for (const [id, sorted] of places) {
    const kind = kinds.get(id)
    const own = kind ? [] : sorted
    if (kind) push(numbers, kind, id)
    for (const place of own)
      push(numbers, `${keyOf(place)}${place.checked ? CHECKED : ""}`, id)
    const mark = titleMark(titleOf.get(id) ?? "")
    const all = own.map(keyOf).sort().join("|")
    if (mark) byMark.set(mark, (byMark.get(mark) ?? new Set()).add(all))
  }
  const titles = new Map<string, string[]>()
  // The title of a budget, or of a bill about one person, is no guide.
  for (const [mark, [all, ...others]] of byMark)
    if (others.length === 0 && all)
      for (const key of all.split("|")) push(titles, key, mark)
  return { numbers: file(write(numbers)), titles: file(write(titles)) }
}

const file = (text: string) =>
  `// Written by yarn index-sorted-bills from the lists beside it. Don't edit it.
// prettier-ignore
export default \`${text}\`
`
