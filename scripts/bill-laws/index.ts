import { existsSync, readFileSync, writeFileSync } from "fs"
import { join } from "path"

/**
 * Writes what a proposal's page reads of the laws each bill would change:
 *
 *     yarn index-bill-laws
 *
 * It makes components/issues/laws/194.ts from 194.tsv here, and adds to
 * names.json there the name of each law that has none yet, from the
 * Legislature's public API.
 */

const COURT = 194
const API = "https://malegislature.gov/api"
const FOLDER = join(__dirname, "../../components/issues/laws")
const NAMES = join(FOLDER, "names.json")
/** The first year whose acts the Legislature's site has. */
const FIRST_ACTS = 1998

type Names = {
  chapters: Record<string, string>
  acts: Record<string, string>
  unlisted: string[]
}

/** Each bill that would change or repeal a law, one to a line. */
export const indexOfLaws = (tsv: string): string =>
  tsv
    .split("\n")
    .slice(1)
    .flatMap(line => {
      const [bill, changes = "", repeals = ""] = line.split("\t")
      return changes || repeals ? [`${bill}|${changes}|${repeals}`] : []
    })
    .join("\n")

export const fileOfLaws = (tsv: string): string =>
  `// Written by yarn index-bill-laws from scripts/bill-laws/${COURT}.tsv. Don't edit it.
// prettier-ignore
export default ${JSON.stringify(indexOfLaws(tsv))}
`

async function read(path: string): Promise<any> {
  for (let tries = 0; tries < 4; tries++)
    try {
      const res = await fetch(`${API}/${path}`)
      if (res.status === 404) return null
      if (res.ok) return await res.json()
    } catch {
      // The site drops some requests. It is asked again.
    }
  return null
}

const sorted = <T>(named: Record<string, T>) =>
  Object.fromEntries(
    Object.entries(named).sort(([a], [b]) =>
      a.localeCompare(b, "en", { numeric: true })
    )
  )

async function main() {
  const tsv = readFileSync(join(__dirname, `${COURT}.tsv`), "utf8")
  writeFileSync(join(FOLDER, `${COURT}.ts`), fileOfLaws(tsv))
  const names: Names = existsSync(NAMES)
    ? JSON.parse(readFileSync(NAMES, "utf8"))
    : { chapters: {}, acts: {}, unlisted: [] }
  const unlisted = new Set(names.unlisted)
  const laws = indexOfLaws(tsv)
    .split(/[\n|]|; /)
    .filter(law => !law.endsWith("(new)"))
  const chapters = new Map<string, Set<string>>()
  const acts = new Set<string>()
  for (const law of laws) {
    const [, chapter, section] = /^GL (\d\S*?)(?::(\S+))?$/.exec(law) ?? []
    if (chapter && !(chapter in names.chapters)) {
      if (!chapters.has(chapter)) chapters.set(chapter, new Set())
      if (section && /^\d+[A-Z]*$/.test(section))
        chapters.get(chapter)!.add(section)
    }
    const act = /^Acts (\d{4} \d+)/.exec(law)?.[1]
    if (act && Number(act.slice(0, 4)) >= FIRST_ACTS && !(act in names.acts))
      acts.add(act)
  }
  for (const [chapter, sections] of Array.from(chapters)) {
    const found = await read(`Chapters/${chapter}`)
    if (!found?.Name) continue
    names.chapters[chapter] = found.Name
    const has = new Set(found.Sections.map(({ Code }: any) => Code))
    for (const section of Array.from(sections))
      if (!has.has(section)) unlisted.add(`${chapter}:${section}`)
  }
  for (const act of Array.from(acts)) {
    const found = await read(`SessionLaws/${act.replace(" ", "/")}`)
    if (found?.Title) names.acts[act] = found.Title
  }
  const written: Names = {
    chapters: sorted(names.chapters),
    acts: sorted(names.acts),
    unlisted: Array.from(unlisted).sort()
  }
  writeFileSync(NAMES, JSON.stringify(written, null, 2) + "\n")
  console.log(
    `${Object.keys(written.chapters).length} chapters and ${
      Object.keys(written.acts).length
    } acts have a name`
  )
}

if (require.main === module)
  main().catch(error => {
    console.error(error)
    process.exit(1)
  })
