/**
 * The laws a bill would change, for the list near the end of a proposal's page.
 * They were read from the bills' texts by a fixed rule, not by AI, and are kept
 * in scripts/bill-laws/194.tsv. `yarn index-bill-laws` writes 194.ts from it, and
 * the names of the laws (names.json), from the Legislature's site.
 */

/** A section of a law, as the page names it: "5", "5D", "17A–17C". */
export type LawSection = {
  number: string
  /** Its current text on the Legislature's site; null for a new one, and for
   * one the site has no page for. */
  href: string | null
  isNew: boolean
  isRepealed: boolean
}

export type Law = {
  /** "General Laws" for a chapter of them, or the year of an act. */
  of: "GL" | "Acts" | "Resolves"
  year: string | null
  /** Null for a new chapter the bill gives no number. */
  chapter: string | null
  name: string | null
  href: string | null
  /** Whether the whole chapter or act is new, or would be repealed. */
  isNew: boolean
  isRepealed: boolean
  sections: LawSection[]
}

export type LawsView = {
  /** The bill they come from, or the carrier's version. */
  bill: string
  laws: Law[]
}

type Names = {
  chapters: Record<string, string>
  acts: Record<string, string>
  /** Sections that bills name and the Legislature's site doesn't have. */
  unlisted: string[]
}

const FILES: Readonly<Record<number, () => Promise<{ default: string }>>> = {
  194: () => import("./194")
}

const SITE = "https://malegislature.gov/Laws"
/** The first year whose acts have pages on the Legislature's site. */
const FIRST_ACTS = 1998

const THIS_CENTURY = 2099

const SMALL = new Set(
  "a an and as at by for from in into of on or the to upon with".split(" ")
)

/** "TAXATION OF INCOMES" as "Taxation of Incomes". */
export const titled = (name: string): string =>
  name
    .replace(/\.$/, "")
    .toLowerCase()
    .split(" ")
    .map((word, i) =>
      i > 0 && SMALL.has(word)
        ? word
        : word.replace(/(^|[-/(“"])([a-z])/g, (_, before, letter) =>
            (before + letter).toUpperCase()
          )
    )
    .join(" ")

const LAW =
  /^(GL|Acts|Resolves)(?: (\d{4}))? (a new chapter|[^ :]+)(?::([^ ]+))?( \(new\))?$/

/** "GL 62:5D (new)", "Acts 2011 194:92", "GL a new chapter": as the list of the
 * bills' laws writes them. */
export function readLaws(
  changes: readonly string[],
  repeals: readonly string[],
  { chapters, acts, unlisted }: Names
): Law[] {
  const found = new Map<string, Law>()
  for (const [text, repealed] of [
    ...changes.map(law => [law, false] as const),
    ...repeals.map(law => [law, true] as const)
  ]) {
    const [, of, year = null, named, section, added] = LAW.exec(text) ?? []
    // One bill names an act of the year 7192.
    if (!of || Number(year) > THIS_CENTURY) continue
    const chapter = named === "a new chapter" ? null : named
    const key = `${of} ${year} ${chapter}`
    const isNew = !chapter || (!section && !!added)
    const at = year ? `${year} ${chapter}` : chapter ?? ""
    const name = (year ? acts : chapters)[at] ?? null
    const law: Law = found.get(key) ?? {
      of: of as Law["of"],
      year,
      chapter,
      name: isNew ? null : name && titled(name),
      href:
        isNew || !chapter
          ? null
          : !year
          ? name && `${SITE}/GeneralLaws/Chapter${chapter}`
          : of === "Acts" && Number(year) >= FIRST_ACTS
          ? `${SITE}/SessionLaws/Acts/${year}/Chapter${chapter}`
          : null,
      isNew,
      isRepealed: false,
      sections: []
    }
    found.set(key, law)
    if (!section) {
      law.isRepealed ||= repealed
      continue
    }
    const number = section.replace(/-/g, "–")
    const before = law.sections.find(one => one.number === number)
    if (before) {
      before.isRepealed ||= repealed
      continue
    }
    law.sections.push({
      number,
      href:
        // An act has one page, and a few kinds of section have none that can be
        // told from the number.
        law.href &&
        !year &&
        !added &&
        /^\d+[A-Z]*$/.test(section) &&
        !unlisted.includes(`${chapter}:${section}`)
          ? `${law.href}/Section${section}`
          : null,
      isNew: !!added,
      isRepealed: repealed
    })
  }
  return inOrder(Array.from(found.values()))
}

const order = (number: string | null) => {
  const [, digits = "0", letters = ""] =
    /^(\d+)([A-Z]*)/.exec(number ?? "") ?? []
  return [Number(digits), letters.length, letters] as const
}
function byNumber(a: string | null, b: string | null): number {
  const [x, y] = [order(a), order(b)]
  return x[0] - y[0] || x[1] - y[1] || x[2].localeCompare(y[2])
}

/** The General Laws first, by chapter, and then the acts by year. */
const inOrder = (laws: Law[]): Law[] =>
  laws
    .map(law => ({
      ...law,
      sections: [...law.sections].sort((a, b) => byNumber(a.number, b.number))
    }))
    .sort(
      (a, b) =>
        Number(!!a.year) - Number(!!b.year) ||
        Number(!a.chapter) - Number(!b.chapter) ||
        Number(a.year) - Number(b.year) ||
        byNumber(a.chapter, b.chapter)
    )

const readNames = async (): Promise<Names> =>
  (await import("./names.json")).default as Names

/** The laws a proposal would change, by the first of its bills that names any:
 * the one it goes by now comes first. Null where none does. */
export async function lawsOfBills(
  court: number,
  bills: readonly string[]
): Promise<LawsView | null> {
  const list = (await FILES[court]?.())?.default
  if (!list) return null
  const names = await readNames()
  for (const bill of bills) {
    const line = list.split("\n").find(line => line.startsWith(`${bill}|`))
    if (!line) continue
    const [, changes, repeals] = line.split("|")
    const split = (laws: string) => laws.split("; ").filter(Boolean)
    const laws = readLaws(split(changes), split(repeals), names)
    if (laws.length > 0) return { bill, laws }
  }
  return null
}

type Named = { changes: string[]; repeals: string[] }

/** The same for a proposal inside an omnibus proposal: what its own sections
 * of a version would change (`yarn omnibus laws`). */
export async function lawsOfInside(
  key: string,
  versions: readonly string[]
): Promise<LawsView | null> {
  const inside: Record<string, Record<string, Named>> = (
    await import("./inside.json")
  ).default
  const names = await readNames()
  for (const bill of versions) {
    const named = inside[key]?.[bill]
    if (!named) continue
    const laws = readLaws(named.changes, named.repeals, names)
    if (laws.length > 0) return { bill, laws }
  }
  return null
}
