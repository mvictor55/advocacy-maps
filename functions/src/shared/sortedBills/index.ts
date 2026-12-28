/**
 * Bills sorted one by one into the sub-issues of their issue
 * (../subIssues.ts), a file for each session and issue: 194/housing.ts.
 *
 * A file is a list to be read and changed by hand, a bill to a line: its
 * number, the number of its sub-issue (or "other"), and its title.
 *
 *     S993 5367 An Act accelerating housing production
 *
 * To move a bill, change the number in the middle, for every number of its
 * proposal. The title is the Legislature's, and next session's bill of the
 * same title is sorted by it, so leave it as it is. A line that starts with #
 * is a note.
 *
 * A bill that is not in the file goes where its proposal does: a new draft
 * needs no line of its own. One whose proposal is not there either has not
 * been looked at, and shows as not sorted yet.
 *
 * A bill belongs to the issue it is about, whichever committee heard it
 * (homeOf in ../subIssues.ts). So a file has bills of other committees too,
 * and a bill its own committee heard may be in another issue's file. Where
 * that issue still goes by its hearings and has no file, the bill is in
 * 194/elsewhere.ts, with the issue's key for a sub-issue's number:
 *
 *     S2701 older-adults An Act to protect assisted living residents
 *
 * Adding a file here is what moves an issue from its hearings to its
 * sub-issues in that session. The files are loaded only when an issue is
 * asked for, so that a reader's browser fetches no more than it needs.
 */

/**
 * The part of an issue for bills somebody looked at that fit none of its
 * sub-issues ("Other housing bills"). It is a last resort and never a
 * default: a bill nobody has looked at has no part at all.
 *
 * It is not on the list of sub-issues, so nothing offers it to follow, and
 * the server has no sub-issue of this number to follow. Its name comes from
 * the issue's (issues.json). A file calls it "other".
 */
export const OTHER_PART = 0

export type SortedBill = {
  id: string
  title: string
  /** The number of its sub-issue, or OTHER_PART. */
  part: number
}

/** A bill sorted into an issue: by its number, or by its title for a later
 * session's (homeOf in ../subIssues.ts). */
export type HomedBill = { id: string; title: string; issue: string }

type Load = () => Promise<{ default: string }>

const FILES: Readonly<Record<number, Readonly<Record<string, Load>>>> = {
  194: {
    housing: () => import("./194/housing")
  }
}

/** The bills that belong to an issue with no file, by session. */
const ELSEWHERE: Readonly<Record<number, Load>> = {
  194: () => import("./194/elsewhere")
}

/** Every session and issue with a file. */
export const SORTED: readonly { court: number; issue: string }[] =
  Object.entries(FILES).flatMap(([court, issues]) =>
    Object.keys(issues).map(issue => ({ court: Number(court), issue }))
  )

export const isSorted = (court: number, issue: string) =>
  SORTED.some(file => file.court === court && file.issue === issue)

const LINE = /^([HS]D?\d+)\s+(\d+|other)\s+(\S.*)$/

const linesOf = (text: string) =>
  text
    .split("\n")
    .map(line => line.trim())
    .filter(line => line && !line.startsWith("#"))

/** Reads a file. A line it can't read is an error, so that a slip of the hand
 * is found by the tests and not by a reader. */
export const readSorted = (text: string): SortedBill[] =>
  linesOf(text).map(line => {
    const [, id, part, title] = LINE.exec(line) ?? []
    if (!id) throw Error(`Can't read this line of sorted bills: ${line}`)
    return { id, title, part: part === "other" ? OTHER_PART : Number(part) }
  })

const HOMED = /^([HS]D?\d+)\s+([a-z][a-z-]*)\s+(\S.*)$/

/** Reads a list of bills that belong to issues with no file. */
export const readElsewhere = (text: string): HomedBill[] =>
  linesOf(text).map(line => {
    const [, id, issue, title] = HOMED.exec(line) ?? []
    if (!id) throw Error(`Can't read this line of sorted bills: ${line}`)
    return { id, issue, title }
  })

const read = new Map<Load, Promise<unknown>>()

/** What a file holds, read once. One that could not be fetched is asked for
 * again next time. */
function once<T>(load: Load, parse: (text: string) => T[]): Promise<T[]> {
  let bills = read.get(load) as Promise<T[]> | undefined
  if (!bills) {
    bills = load().then(file => parse(file.default))
    read.set(load, bills)
    bills.catch(() => read.delete(load))
  }
  return bills
}

/** The bills of an issue sorted in a session; none where it has no file. */
export const sortedBills = async (
  court: number,
  issue: string
): Promise<SortedBill[]> =>
  isSorted(court, issue) ? once(FILES[court][issue], readSorted) : []

/** Every bill sorted in a session, with the issue it belongs to. */
export async function homedBills(court: number): Promise<HomedBill[]> {
  const elsewhere = ELSEWHERE[court]
  const lists = await Promise.all([
    ...SORTED.filter(file => file.court === court).map(async ({ issue }) =>
      (
        await sortedBills(court, issue)
      ).map(({ id, title }) => ({
        id,
        title,
        issue
      }))
    ),
    elsewhere ? once(elsewhere, readElsewhere) : []
  ])
  return lists.flat()
}
