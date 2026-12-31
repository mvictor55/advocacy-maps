import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs"
import { join } from "path"
import { currentGeneralCourt, readPicks } from "../../functions/src/shared"
import { readApart, savedProposals } from "../../functions/src/shared/proposals"
import {
  listedCourts,
  readLists
} from "../../functions/src/shared/sortedBills/lists"
import { readCsv, toCsv } from "../hearing-review/review"
import { readPublic } from "../public-firestore"
import { matchRows, subIssueRows, UnsureMatch, UnsurePick } from "./lists"

/**
 * Two spreadsheets for a person: the sub-issues AI was unsure of, and the bills
 * with nearly the same text whose main point AI could not tell to be the same.
 * Each has an empty last column for the answer. The site neither shows them nor
 * links to them.
 *
 *   yarn review-lists [session] [Firebase project]
 *
 * It writes them to docs/review, and nothing else. For a session sorted in this
 * folder it reads the lists here; for a later one, what AI stored on the bills,
 * through Firestore's public REST API.
 *
 * An answer goes into the files it is about: a sub-issue's into sortedBills (the
 * top of index.ts there says how), and two bills' into proposals/194/apart.txt
 * or, for a later session, proposals/decided.ts.
 */

const SITE =
  "https://maple-challenge-git-maple-3-mvictor55s-projects.vercel.app"
const SHARED = join(__dirname, "../../functions/src/shared")

type Lists = { picks: UnsurePick[]; matches: UnsureMatch[] }

async function fromFolder(court: number): Promise<Lists> {
  const bills = readLists(court)
  const titles = new Map(bills.map(({ id, title }) => [id, title]))
  const { together } = await savedProposals(court)
  // Why AI picked each, as it wrote it when it sorted the session.
  const file = join(__dirname, `../sorting/${court}/picks.csv`)
  const reasons = new Map(
    (existsSync(file) ? readCsv(readFileSync(file, "utf8")) : []).map(row => [
      `${row.bill} ${row.sub_issue}`,
      row
    ])
  )
  const unsure = join(SHARED, `proposals/${court}/unsure.txt`)
  return {
    picks: bills.flatMap(({ id, title, place }) => {
      if (!place?.unsure || place.checked) return []
      const why = reasons.get(`${id} ${place.part || "other"}`)
      return [
        {
          id,
          title,
          issue: place.issue,
          part: place.part,
          reason: why?.reason,
          missingLaws: why?.missing_laws ? [why.missing_laws] : [],
          proposal: together.get(id)
        }
      ]
    }),
    matches: (existsSync(unsure) ? readFileSync(unsure, "utf8") : "")
      .split("\n")
      .flatMap(line => {
        const read = readApart(line)
        return read ? [{ ...read, title: titles.get(read.bills[0]) ?? "" }] : []
      })
  }
}

async function fromDatabase(court: number, project: string): Promise<Lists> {
  const at = `generalCourts/${court}`
  const [bills, checks] = await Promise.all([
    readPublic(project, `${at}/bills`, [
      "content.Title",
      "proposal",
      "subIssues"
    ]),
    readPublic(project, `${at}/proposalChecks`, [
      "bills",
      "answer",
      "differs",
      "why"
    ])
  ])
  const titles = new Map(
    bills.map(({ id, data }) => [id, String(data.content?.Title ?? "").trim()])
  )
  type Stored = {
    picks?: { id: number | string; reason: string; unsure?: boolean }[]
    missingLaws?: string[]
  }
  return {
    picks: bills.flatMap(({ id, data }) => {
      const { picks = [], missingLaws }: Stored = data.subIssues ?? {}
      return picks
        .filter(({ unsure }) => unsure)
        .flatMap(pick =>
          (readPicks({ picks: [pick] })?.places ?? []).map(place => ({
            ...place,
            id,
            title: titles.get(id)!,
            reason: pick.reason,
            missingLaws,
            proposal: data.proposal
          }))
        )
    }),
    matches: checks
      .filter(({ data }) => data.answer === "unsure")
      .map(({ data }) => ({
        ...(data as Pick<UnsureMatch, "bills" | "differs" | "why">),
        title: titles.get(data.bills[0]) ?? ""
      }))
  }
}

async function main() {
  const [court = currentGeneralCourt, project = "digital-testimony-dev"] =
    process.argv.slice(2)
  const session = Number(court)
  const { picks, matches } = listedCourts().includes(session)
    ? await fromFolder(session)
    : await fromDatabase(session, String(project))
  const folder = join(__dirname, "../../docs/review")
  mkdirSync(folder, { recursive: true })
  for (const [name, rows] of [
    ["sub-issues", subIssueRows(session, picks, SITE)],
    ["matching-bills", matchRows(session, matches)]
  ] as const) {
    if (rows.length === 0) {
      console.log(`Nothing to check in ${name}`)
      continue
    }
    const file = `${session}-${name}-to-check.csv`
    writeFileSync(join(folder, file), toCsv(rows))
    console.log(`docs/review/${file}: ${rows.length} to check`)
  }
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
