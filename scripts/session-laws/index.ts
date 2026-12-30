import { readFileSync, writeFileSync } from "fs"
import { join } from "path"
import { readWithLater } from "../../components/issues/histories"
import type { SessionLawData } from "../../components/wrapped/types"
import { actsOf, ApiAct, buildLaws } from "../../components/wrapped/data/acts"

/**
 * Brings a session's laws up to date (docs/legislature-wrapped.md):
 *
 *   yarn session-laws --court 194
 *
 * It reads the Legislature's lists of acts and MAPLE's copies of the bills
 * behind them, and rewrites components/wrapped/data/<court>.json. It writes
 * nothing else, and prints the acts that need a person: a new one whose type
 * its title doesn't tell, one that may name a private person, and a title that
 * was changed on its way.
 */

const API = "https://malegislature.gov/api/SessionLaws"

async function main() {
  const at = process.argv.indexOf("--court")
  const court = Number(process.argv[at + 1])
  if (at < 0 || !Number.isInteger(court)) throw Error("Give a --court")
  const path = join(__dirname, `../../components/wrapped/data/${court}.json`)
  const data = JSON.parse(readFileSync(path, "utf8")) as SessionLawData
  const years = Object.keys(data.sources)

  const lists: ApiAct[] = []
  for (const year of years) {
    const res = await fetch(`${API}/${year}`)
    if (!res.ok) throw Error(`Reading the acts of ${year}: ${res.status}`)
    lists.push(...((await res.json()) as ApiAct[]))
  }
  const acts = actsOf(court, lists)
  const bills = await readWithLater(
    court,
    acts.map(a => a.bill)
  )
  const unread = acts.filter(a => !bills.has(a.bill))
  const { laws, look } = buildLaws(acts, bills, data)
  writeFileSync(
    path,
    JSON.stringify(
      { ...data, readOn: new Date().toISOString().slice(0, 10), laws },
      null,
      1
    ) + "\n"
  )
  console.log(`${laws.length} acts, ${laws.length - data.laws.length} new`)
  unread.forEach(a =>
    console.log(`${a.year}-${a.chapter}: MAPLE has no copy of ${a.bill}`)
  )
  look.forEach(line => console.log(line))
}

main()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
