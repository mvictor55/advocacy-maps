import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs"
import { join } from "path"
import {
  besides,
  commonRuns,
  lawsChanged,
  lawsOf
} from "../../functions/src/shared/biggerBills/common"
import {
  inFinal,
  pairOf,
  readSections
} from "../../functions/src/shared/biggerBills/match"
import { BIGGER_BILLS } from "../../functions/src/shared/biggerBills"
import { checkBill, lawsToCheck } from "./check"

/**
 * Finds the proposals that may be in a bigger bill, and checks the ones on
 * file against the texts. It reads the bills MAPLE has and the General Laws,
 * and writes only to the folder given. docs/bigger-bills.md has the steps.
 *
 *   yarn bigger-bills find 194 H5576 S3228 --out /tmp/bigger-bills
 *   yarn bigger-bills find 194 H4615 S2670 --final H4761 --out ...
 *   yarn bigger-bills check --out /tmp/bigger-bills
 */

const PROJECT = "digital-testimony-dev"
const ROOT = `projects/${PROJECT}/databases/(default)/documents`
const URL = `https://firestore.googleapis.com/v1/${ROOT}`

export type BillText = { id: string; title: string; text: string }

/** Runs a job over a list, a few at a time. */
async function each<T>(
  list: T[],
  many: number,
  job: (one: T) => Promise<void>
) {
  const left = [...list]
  await Promise.all(
    Array.from({ length: many }, async () => {
      for (let one = left.shift(); one !== undefined; one = left.shift())
        await job(one)
    })
  )
}

/** A file the folder already has, or what is read for it. */
async function kept<T>(folder: string, name: string, read: () => Promise<T>) {
  const path = join(folder, name)
  if (existsSync(path)) return JSON.parse(readFileSync(path, "utf8")) as T
  const value = await read()
  writeFileSync(path, JSON.stringify(value))
  return value
}

/** Every bill of a session with its text. */
async function readBills(court: number): Promise<BillText[]> {
  const bills: BillText[] = []
  // The numbers run to a few thousand in each branch; a page starts at each
  // hundred of the ids, which are in the order of text.
  const starts = ["H", "S"].flatMap(branch =>
    Array.from({ length: 90 }, (_, i) => `${branch}${i + 10}`)
  )
  const single = ["H", "S"].flatMap(branch =>
    Array.from({ length: 9 }, (_, i) => `${branch}${i + 1}`)
  )
  const add = (docs: any[]) => {
    for (const doc of docs) {
      const fields = doc?.fields?.content?.mapValue?.fields
      bills.push({
        id: doc.name.split("/").pop(),
        title: fields?.Title?.stringValue ?? "",
        text: fields?.DocumentText?.stringValue ?? ""
      })
    }
  }
  const select = {
    fields: ["content.Title", "content.DocumentText"].map(fieldPath => ({
      fieldPath
    }))
  }
  const name = (id: string) => ({
    referenceValue: `${ROOT}/generalCourts/${court}/bills/${id}`
  })
  const of = (op: string, id: string) => ({
    fieldFilter: { field: { fieldPath: "__name__" }, op, value: name(id) }
  })
  const query = async (filters: object[]) => {
    const res = await fetch(`${URL}/generalCourts/${court}:runQuery`, {
      method: "POST",
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: "bills" }],
          select,
          where: { compositeFilter: { op: "AND", filters } }
        }
      })
    })
    if (!res.ok) throw Error(`Reading bills: ${res.status}`)
    add(((await res.json()) as any[]).flatMap(({ document }) => document ?? []))
  }
  await each([...single, ...starts], 12, id =>
    single.includes(id)
      ? query([of("EQUAL", id)])
      : query([of("GREATER_THAN_OR_EQUAL", id), of("LESS_THAN", `${id}\uf8ff`)])
  )
  return bills
}

/** The words of today's General Laws, by "40R:9"; "" for a section the
 * Legislature's site has none for. */
async function readLaws(folder: string, places: string[]) {
  const path = join(folder, "laws.json")
  const laws: Record<string, string> = existsSync(path)
    ? JSON.parse(readFileSync(path, "utf8"))
    : {}
  await each(
    places.filter(place => !(place in laws)),
    8,
    async place => {
      const [chapter, section] = place.split(":")
      const name = section.replace(" ", "").replace("/", "~")
      const res = await fetch(
        `https://malegislature.gov/api/Chapters/${chapter}/Sections/${encodeURIComponent(
          name
        )}`
      ).catch(() => null)
      laws[place] = res?.ok
        ? await res.json().then(
            body => body.Text ?? "",
            () => ""
          )
        : ""
    }
  )
  writeFileSync(path, JSON.stringify(laws))
  return laws
}

/** What does not count as shared with some bills, given every bill's text. */
async function commonTo(folder: string, ids: string[], bills: BillText[]) {
  const big = bills.filter(({ id }) => ids.includes(id))
  const laws = await readLaws(
    folder,
    Array.from(new Set(big.flatMap(({ text }) => lawsChanged(text))))
  )
  const runs = new Set<string>()
  for (const { text } of big)
    for (const section of readSections(text))
      for (const run of Array.from(section.runs)) runs.add(run)
  const missing = Object.keys(laws).filter(place => !laws[place])
  if (missing.length > 0)
    console.log(`No text of today's law for: ${missing.join(", ")}`)
  return commonRuns(
    runs,
    bills.filter(({ id }) => !ids.includes(id)),
    Object.values(laws)
  )
}

async function find(
  folder: string,
  court: number,
  versions: string[],
  final: string | null
) {
  const bills = await kept(folder, `bills-${court}.json`, () =>
    readBills(court)
  )
  const textOf = (id: string) => bills.find(bill => bill.id === id)?.text ?? ""
  for (const id of [...versions, ...(final ? [final] : [])])
    if (!textOf(id)) throw Error(`MAPLE has no text for ${id}`)
  const common = await commonTo(
    folder,
    [...versions, ...(final ? [final] : [])],
    bills
  )
  const big = versions.map(id => ({ id, sections: readSections(textOf(id)) }))
  type Section = (typeof big)[0]["sections"][0]
  const holders = new Map<string, Set<Section>>()
  for (const { sections } of big)
    for (const section of sections)
      for (const run of Array.from(section.runs))
        if (!common.has(run))
          holders.set(run, (holders.get(run) ?? new Set()).add(section))
  const last = final && { bill: final, sections: readSections(textOf(final)) }
  /** Each section of a smaller bill, with those of the bigger it is like. */
  const near: { id: string; title: string; section: Section; to: Section[] }[] =
    []
  for (const { id, title, text } of bills) {
    if (versions.includes(id) || id === final) continue
    for (const section of readSections(text)) {
      const to = new Set(
        Array.from(section.runs).flatMap(run =>
          Array.from(holders.get(run) ?? [])
        )
      )
      const like = Array.from(to).filter(other =>
        pairOf(section, other, common)
      )
      if (like.length > 0) near.push({ id, title, section, to: like })
    }
  }
  const laws = await readLaws(
    folder,
    Array.from(new Set(near.flatMap(({ section }) => lawsOf(section.places))))
  )
  const found = near.flatMap(({ id, title, section, to }) => {
    const mine = besides(
      common,
      lawsOf(section.places).map(place => laws[place])
    )
    return to.flatMap(other => {
      const pair = pairOf(section, other, mine)
      const version = big.find(({ sections }) => sections.includes(other))!
      return pair
        ? [
            {
              bill: id,
              title: title.trim(),
              version: version.id,
              ...pair,
              final: last && inFinal(other, last, common)
            }
          ]
        : []
    })
  })
  found.sort((a, b) => b.shared - a.shared)
  const out = join(folder, `found-${court}-${versions.join("-")}.json`)
  writeFileSync(out, JSON.stringify(found, null, 2))
  console.log(
    `${found.length} places in ${versions.join(" and ")} like a section of ${
      new Set(found.map(({ bill }) => bill)).size
    } bills: ${out}`
  )
}

async function check(folder: string) {
  let wrong = 0
  for (const bigger of BIGGER_BILLS) {
    const { court, versions, final, name } = bigger
    const bills = await kept(folder, `bills-${court}.json`, () =>
      readBills(court)
    )
    const ids = [...versions.map(v => v.bill), ...(final ? [final] : [])]
    const common = await commonTo(folder, ids, bills)
    const laws = await readLaws(folder, lawsToCheck(bigger, bills))
    const problems = checkBill(bigger, bills, common, laws)
    for (const problem of problems) console.log(`${name}: ${problem}`)
    wrong += problems.length
    console.log(
      `${name}: ${bigger.matches.reduce(
        (sum, match) => sum + match.places.length,
        0
      )} places checked, ${problems.length} wrong`
    )
  }
  if (wrong > 0) process.exitCode = 1
}

async function main() {
  const args = process.argv.slice(2)
  const option = (name: string) => {
    const at = args.indexOf(name)
    return at < 0 ? null : args.splice(at, 2)[1]
  }
  const folder = option("--out")
  const final = option("--final")
  const [command, court, ...versions] = args
  if (!folder) throw Error("Say where to keep what is read: --out <folder>")
  mkdirSync(folder, { recursive: true })
  if (command === "check") return check(folder)
  if (command === "find" && versions.length > 0)
    return find(folder, Number(court), versions, final)
  throw Error("Use: find <session> <bill> [<bill>] [--final <bill>], or check")
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
