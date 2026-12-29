import { runsOf, wordsOf } from "./compare"
import { billSections, LawPlace, lawPlaces } from "./text"

/** Bills under more titles than this have a run by habit. */
const TITLES = 8

const MONEY = /\bmaking (?:certain )?appropriations\b/i

/** Under what a bill counts among those that have a run: its title, so that a
 * bill and its redrafts count once. Budgets are all one title, and are full
 * of the same words, so each of those counts. */
const countedAs = ({ id, title }: { id: string; title: string }) =>
  MONEY.test(title) ? id : title.toLowerCase().replace(/[^a-z]+/g, " ")

/** The runs of some texts that do not count as shared: those that are in the
 * law already, and those many bills have. */
export function commonRuns(
  runs: ReadonlySet<string>,
  bills: Iterable<{ id: string; title: string; text: string }>,
  laws: Iterable<string>
): Set<string> {
  const under = new Map<string, Set<string>>()
  for (const bill of bills)
    for (const run of new Set(runsOf(wordsOf(bill.text).words)))
      if (runs.has(run)) {
        const titles = under.get(run) ?? new Set()
        under.set(run, titles.add(countedAs(bill)))
      }
  const common = new Set<string>()
  under.forEach((titles, run) => titles.size > TITLES && common.add(run))
  for (const law of laws)
    for (const run of runsOf(wordsOf(law).words)) common.add(run)
  return common
}

/** The sections of the General Laws a bill changes that are there today:
 * "40R:9". */
export const lawsChanged = (text: string): string[] =>
  Array.from(new Set(lawPlaces(billSections(text)).flatMap(lawsOf)))

/** What does not count between a smaller bill's section and any other: besides
 * the runs in `common`, what the law that section changes says today. */
export function besides(
  common: { has(run: string): boolean },
  laws: string[]
): { has(run: string): boolean } {
  const own = new Set(laws.flatMap(law => runsOf(wordsOf(law).words)))
  return own.size === 0
    ? common
    : { has: run => common.has(run) || own.has(run) }
}

/** The sections of the law one section of a bill changes, as "40R:9". */
export const lawsOf = (places: LawPlace[]): string[] =>
  places.flatMap(({ chapter, section, isNew }) =>
    section && !isNew ? [`${chapter}:${section}`] : []
  )
