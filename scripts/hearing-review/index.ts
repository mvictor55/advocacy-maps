import { existsSync, readFileSync, writeFileSync } from "fs"
import { join } from "path"
import { ISSUES, OTHER_PART, subIssueOf } from "../../functions/src/shared"
import { proposalHref } from "../../components/issues/address"
import {
  IndexedHearing,
  listCourtHearings,
  readIssue
} from "../../components/issues/catalog"
import {
  isSorted,
  Proposal,
  SortedUnder
} from "../../components/issues/proposals"
import { recordDay, recordHearing } from "../../components/issues/record"
import {
  FEWEST_SORTED,
  HearingLean,
  MOSTLY,
  readCsv,
  reviewRows,
  toCsv
} from "./review"

/**
 * A list for a person to check MAPLE's sorting by, from the hearings: where
 * most of a hearing's proposals are in one sub-issue, those that are elsewhere.
 *
 *   yarn hearing-review --court 194 --out docs/hearing-review-list.csv
 *   yarn hearing-review --court 194             (prints the numbers alone)
 *
 * It reads the bills and hearings the site reads, and writes nothing but the
 * file. It moves no proposal, and never fills in a person's columns: those
 * already filled in the file are kept. docs/sorting-rules.md is where the
 * rules are; which of them settled a proposal is in rules/194.csv here.
 */

const PREVIEW =
  "https://maple-challenge-git-maple-3-mvictor55s-projects.vercel.app"

const option = (name: string) => {
  const at = process.argv.indexOf(`--${name}`)
  return at < 0 ? undefined : process.argv[at + 1]
}

const words = JSON.parse(
  readFileSync(join(__dirname, "../../public/locales/en/issues.json"), "utf8")
)

/** "Housing: Emergency shelter". */
const placeName = ({ issue, part }: SortedUnder) =>
  `${words.catalog.issues[issue]}: ${
    part === OTHER_PART
      ? "Other"
      : (typeof part === "number" && subIssueOf(part)?.name) || ""
  }`

/** Every sorted proposal of a session, once each, whichever issues list it. */
async function readSorted(court: number): Promise<Proposal[]> {
  const byBill = new Map<string, Proposal>()
  const left = ISSUES.map(({ key }) => key)
  await Promise.all(
    [1, 2, 3, 4].map(async () => {
      for (let key = left.shift(); key; key = left.shift()) {
        const { proposals } = await readIssue(court, key)
        if (!proposals) throw Error(`Could not read ${key}`)
        for (const proposal of proposals) {
          // The copy of an issue it was sorted into has all its numbers.
          if (!isSorted(proposal, key)) continue
          for (const id of proposal.numbers) byBill.set(id, proposal)
        }
      }
    })
  )
  return Array.from(new Set(byBill.values()))
}

async function main() {
  const court = Number(option("court"))
  if (!court) throw Error("Name the session: --court 194")
  const least = Number(option("least") ?? FEWEST_SORTED)
  const mostly = Number(option("mostly") ?? MOSTLY)
  const [hearings, proposals] = await Promise.all([
    listCourtHearings(court),
    readSorted(court)
  ])
  const leans: HearingLean<IndexedHearing>[] = []
  const rows = reviewRows(hearings, proposals, { least, mostly, leans })
  console.log(
    `${hearings.length} hearings, ${leans.length} that lean one way, ${rows.length} proposals to look at`
  )

  const rulesFile = join(__dirname, "rules", `${court}.csv`)
  const rules = new Map(
    existsSync(rulesFile)
      ? readCsv(readFileSync(rulesFile, "utf8")).map(row => [
          row["Bill"],
          row["Rule"]
        ])
      : []
  )
  const out = option("out")
  if (!out) return
  const answered = new Map(
    existsSync(out)
      ? readCsv(readFileSync(out, "utf8")).flatMap(row =>
          row["Bill numbers"].split(", ").map(id => [id, row] as const)
        )
      : []
  )
  const said = (numbers: string[], column: string) =>
    numbers.map(id => answered.get(id)?.[column]).find(Boolean) ?? ""
  const shared = (list: string[]) => list.join(" / ")
  writeFileSync(
    out,
    toCsv(
      rows.map(({ proposal, at }) => {
        const { numbers, title, under } = proposal
        const records = at.map(({ hearing }) => recordHearing(hearing))
        return {
          "Bill numbers": numbers.join(", "),
          Title: title,
          "Link to the proposal": `${PREVIEW}${proposalHref(
            court,
            proposal.id
          )}`,
          "Hearing date": shared(
            at.map(({ hearing }) => recordDay(hearing.startsAt))
          ),
          Committee: shared(records.map(r => r?.committee ?? "Not named")),
          "Hearing topic": shared(records.map(r => r?.topic ?? "None given")),
          "Where most of that hearing's proposals are": shared(
            at.map(
              ({ lean }) =>
                `${placeName(lean.place)} (${lean.most} of ${lean.sorted})`
            )
          ),
          "Where this one is": shared(under!.map(placeName)),
          "Rule that put it there":
            numbers.map(id => rules.get(id)).find(Boolean) ?? "",
          "Right place? (yes/no)": said(numbers, "Right place? (yes/no)"),
          "Better place": said(numbers, "Better place"),
          "Checked by": said(numbers, "Checked by")
        }
      })
    )
  )
  console.log(`Wrote ${out}`)
}

main().catch(e => {
  console.error(e)
  process.exit(1)
})
