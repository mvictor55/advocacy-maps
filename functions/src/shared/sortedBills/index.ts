/**
 * Bills sorted one by one, each into the sub-issues it is about
 * (../subIssueList.ts), a folder for each session.
 *
 * What a person reads and changes is the lists, one for each issue
 * (194/housing.txt), a bill to a line: its number, the number of its sub-issue
 * (or "other"), and its title.
 *
 *     S993 5367 An Act accelerating housing production
 *
 * A bill can have several sub-issues, all equal: it has a line for each, on the
 * list of the issue that one is under. Two marks can follow the sub-issue's
 * number:
 *
 *     S993 5367? An Act …    AI picked it, and was unsure
 *     S993 5367* An Act …    a person checked it
 *     S993 5367?* An Act …   both
 *
 * The site says which a person checked. It never says that AI was unsure: that
 * is for the people who check (docs/sorting-rules.md).
 *
 * To change a bill's sub-issue, change its line; to add one, add a line. Bills
 * with the same text are one proposal, so a line for one of them is enough. The
 * title is the Legislature's, and next session's bill of the same title is
 * sorted by it, so leave it as it is. A line that starts with # is a note. Then
 * run
 *
 *     yarn index-sorted-bills
 *
 * which writes numbers.ts and titles.ts, the two files the site reads. They
 * have what a page needs and no more: a session's lists come to most of a
 * megabyte, and a reader's browser asks for these. The tests fail while they
 * and the lists disagree (sorted.test.ts).
 *
 * A bill goes by what it would change, whichever committee heard it. One that
 * replaced others has their sub-issues beside its own, so a new draft needs no
 * line. One with none, whose proposal and earlier versions have none, has not
 * been looked at, and shows as not sorted yet.
 *
 * Budget, bond and omnibus bills cover many subjects. They have a list too
 * (194/many.txt, with no number in the middle), and have no sub-issue.
 */

/**
 * The part of an issue for bills somebody looked at that fit none of its
 * sub-issues ("Other housing bills"). It is a last resort and never a
 * default: a bill nobody has looked at has no part at all.
 *
 * It is not on the list of sub-issues, so nothing offers it to follow, and
 * the server has no sub-issue of this number to follow. Its name comes from
 * the issue's (issues.json). A list calls it "other".
 */
export const OTHER_PART = 0

/** Stands for a part in the address of a bill that covers many subjects. It is
 * none: no menu lists it, and its page is that of all such bills. */
export const MANY_SUBJECTS = -1

/** One place a bill was sorted into. */
export type SortedPlace = {
  /** The key of the issue. */
  issue: string
  /** The number of its sub-issue, or OTHER_PART. */
  part: number
  /** Whether a person checked it. */
  checked?: true
}

/** What the lists of a session come to. */
export type SortedIndex = {
  /** By bill number, each with every place it has. */
  places: ReadonlyMap<string, readonly SortedPlace[]>
  /** The bills that cover many subjects. */
  many: ReadonlySet<string>
}

type Load = () => Promise<{ default: string }>

const FILES: Readonly<Record<number, { numbers: Load; titles: Load }>> = {
  194: {
    numbers: () => import("./194/numbers"),
    titles: () => import("./194/titles")
  }
}

/** What numbers.ts and titles.ts call the bills that cover many subjects. */
export const MANY = "many"

/** The words of a title that tell one bill from another, or "" where there
 * are too few to ("An Act relative to transportation" is a dozen bills). The
 * House and Senate often file one bill as "to prevent" and "preventing". */
export const titleKey = (title: string) => {
  const words = title
    .toLowerCase()
    .replace(/^\s*(an act|resolves?)\s+/, "")
    .replace(
      /^(relative to|relating to|related to|concerning|regarding|to)\s+/,
      ""
    )
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .map(word => word.replace(/ing$/, "").replace(/e$/, ""))
  return words.length > 1 ? words.join(" ") : ""
}

/** A short mark that stands for a title in titles.ts: the same for two titles
 * of one key, and "" for a title too short to go by. Two of some 6,000 titles
 * have the same by chance about once in 200 sets of them, which the tests
 * would tell (sorted.test.ts). */
export const titleMark = (title: string) => {
  const key = titleKey(title)
  if (!key) return ""
  // FNV-1a, 32 bits.
  let hash = 0x811c9dc5
  for (let i = 0; i < key.length; i++)
    hash = Math.imul(hash ^ key.charCodeAt(i), 0x01000193)
  return (hash >>> 0).toString(36)
}

/** In numbers.ts, after the sub-issue of bills a person checked it for. */
export const CHECKED = "*"

/** Several lists of places as one: each place once, checked where any of them
 * says so. A bill that fits a sub-issue is not among those that fit none. */
export function mergePlaces<P extends SortedPlace>(
  lists: Iterable<readonly P[]>
): P[] {
  const all = new Map<string, P>()
  for (const list of lists)
    for (const place of list) {
      const key = `${place.issue} ${place.part}`
      const same = all.get(key)
      if (!same || (place.checked && !same.checked)) all.set(key, place)
    }
  const places = [...all.values()]
  const fits = places.filter(({ part }) => part !== OTHER_PART)
  return fits.length > 0 ? fits : places
}

/** Reads numbers.ts or titles.ts: a sub-issue to a line, with its issue, its
 * number and what has it. */
export function readIndex(text: string): SortedIndex {
  const places = new Map<string, SortedPlace[]>()
  const many = new Set<string>()
  for (const line of text.split("\n")) {
    const [issue, part, ...items] = line.trim().split(" ")
    if (issue === MANY) [part, ...items].forEach(item => many.add(item))
    else if (issue) {
      const place: SortedPlace = {
        issue,
        part: parseInt(part, 10),
        ...(part.endsWith(CHECKED) && { checked: true as const })
      }
      for (const item of items) {
        const own = places.get(item)
        if (own) own.push(place)
        else places.set(item, [place])
      }
    }
  }
  return { places, many }
}

const EMPTY: SortedIndex = { places: new Map(), many: new Set() }

const read = new Map<Load, Promise<SortedIndex>>()

/** What a file holds, read once. One that could not be fetched is asked for
 * again next time. */
function once(load: Load | undefined): Promise<SortedIndex> {
  if (!load) return Promise.resolve(EMPTY)
  let index = read.get(load)
  if (!index) {
    index = load().then(file => readIndex(file.default))
    read.set(load, index)
    index.catch(() => read.delete(load))
  }
  return index
}

/** Where each bill of a session was sorted; nothing for a session whose bills
 * nobody has sorted. */
export const sortedByNumber = (court: number) => once(FILES[court]?.numbers)

/** Where the bills of each title were sorted, by its mark (titleMark). A title
 * whose bills have different sub-issues is not among them. */
export const sortedByTitle = (court: number) => once(FILES[court]?.titles)
