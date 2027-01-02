import { existsSync, readdirSync, readFileSync } from "fs"
import { join } from "path"
import {
  decisions,
  GOVERNORS,
  wholeTextDecision,
  Decision,
  HistoryLine,
  Outcome
} from "../../functions/src/shared/amendments/history"
import {
  isWholeText,
  listedIn,
  readPage
} from "../../functions/src/shared/amendments/text"
import { isConsolidated } from "../../functions/src/shared/amendments/facts"
import type { Kept, KeptBill } from "./fetch"

/** An amendment as it was collected, with what the history says of it. */
export type ReadAmendment = {
  bill: string
  branch: "House" | "Senate"
  /** "67", "428.1", or a consolidated one's letter. */
  number: string
  title: string
  /** The member's full name, a committee's, or as much as its text says. */
  sponsor: string
  committee: boolean
  outcome: Outcome | null
  /** Where the outcome was read: the history comes first. */
  from: "history" | "feed" | null
  date: string | null
  together: number | null
  vote: [number, number] | null
  redraft: number | null
  /** The number it is also printed under. */
  printed: string | null
  /** Whether that is a whole new text for the bill. */
  whole: boolean
  /** The consolidated amendments whose text lists it. */
  under: string[]
  text: string
  /** What the feed calls its outcome, for the checks. */
  feedSays: string | null
}

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8"))

const FROM_FEED: Record<string, Outcome> = {
  Adopted: "adopted",
  "Adopted, as Changed": "adopted",
  "Adopted, as Amended": "adopted",
  "Laid aside": "laidAside",
  Rejected: "rejected",
  Withdrawn: "withdrawn",
  Consolidated: "consolidated"
}

/** "Ms. Creem and Mr. Eldridge move", "Mr. Rogers of Cambridge moves". */
const MOVES =
  /^(?:Messrs|Mrs|Mr|Ms|Mx|Miss|Representative|Rep|Senator|Sen)s?\.? +([^,]+?)(?:,| and | moves?\b| of )/i

/** The last name in a full one: "Steven Owens", "John J. Mahoney, Jr.". */
export const lastName = (full: string) =>
  full
    .replace(/,? (?:Jr|Sr|II|III|IV)\.?$/i, "")
    .trim()
    .split(/\s+/)
    .pop() ?? ""
const plainName = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[^a-z]/gi, "")
    .toLowerCase()

/** Every amendment in a folder (fetch.ts), by the bill it was filed to. */
export function readAmendments(folder: string) {
  const bills = new Map<string, KeptBill>()
  const amendments: ReadAmendment[] = []
  const missing: { bill: string; branch: string; number: string }[] = []
  for (const bill of readdirSync(folder)) {
    const path = join(folder, bill, "bill.json")
    if (!existsSync(path)) continue
    const kept = readJson<KeptBill>(path)
    bills.set(bill, kept)
    const own = new Map<string, Decision>()
    // A number is used once in each chamber, whose lines say which it is.
    for (const branch of ["House", "Senate"])
      for (const [number, decided] of decisions(
        (kept.history as HistoryLine[]).filter(line => line.Branch === branch)
      ))
        own.set(`${branch} ${number}`, decided)
    const read: ReadAmendment[] = []
    for (const { number, branch, document } of kept.listed) {
      if (document) {
        const decided = [...own].find(([key]) => key.endsWith(` ${GOVERNORS}`))
        read.push({
          bill,
          branch,
          number: GOVERNORS,
          title: "",
          sponsor: "",
          committee: false,
          outcome: decided?.[1].outcome ?? null,
          from: decided ? "history" : null,
          date: decided?.[1].date ?? null,
          together: null,
          vote: null,
          redraft: null,
          printed: document,
          whole: false,
          under: [],
          text: "",
          feedSays: null
        })
        continue
      }
      const file = join(folder, bill, `${branch}-${number}.json`)
      if (!existsSync(file)) {
        missing.push({ bill, branch, number })
        continue
      }
      const { feed, page: html } = readJson<Kept>(file)
      const page = html ? readPage(html) : null
      const text: string = feed?.Text ?? page?.paragraphs.join("\n") ?? ""
      const printed: string | null = feed?.Bill?.BillNumber ?? null
      const whole = !!printed && isWholeText(text)
      const decided =
        own.get(`${branch} ${number}`) ??
        (whole ? wholeTextDecision(printed, kept.history) : null)
      const outcome =
        decided?.outcome ??
        FROM_FEED[feed?.Action] ??
        (page?.withdrawn ? "withdrawn" : null)
      read.push({
        bill,
        branch: branch as ReadAmendment["branch"],
        number,
        title: (feed?.Title ?? page?.title ?? "").replace(/\s+/g, " ").trim(),
        sponsor: feed?.Sponsor?.Name?.trim() ?? MOVES.exec(text)?.[1] ?? "",
        committee: feed?.Sponsor?.Type === 2,
        outcome,
        from: decided ? "history" : outcome ? "feed" : null,
        date: decided?.date ?? null,
        together: decided?.together ?? null,
        vote: decided?.vote ?? null,
        redraft: feed?.RedraftNumber ?? page?.redraft ?? null,
        printed,
        whole,
        under: [],
        text,
        feedSays: feed?.Action ?? null
      })
    }
    for (const { number, branch, text } of read)
      if (isConsolidated({ number })) {
        const listed = new Set(listedIn(text))
        for (const one of read)
          if (one.branch === branch && listed.has(one.number))
            one.under.push(number)
      }
    amendments.push(...read)
  }
  // A text has a last name only. The feed has the rest of it on others.
  const names = new Map<string, Set<string>>()
  for (const { sponsor, branch, committee } of amendments)
    if (!committee && /\s/.test(sponsor)) {
      const key = `${branch} ${plainName(lastName(sponsor))}`
      names.set(key, (names.get(key) ?? new Set()).add(sponsor))
    }
  for (const one of amendments) {
    if (one.committee || !one.sponsor || /\s/.test(one.sponsor)) continue
    const full = names.get(`${one.branch} ${plainName(one.sponsor)}`)
    if (full?.size === 1) one.sponsor = [...full][0]
  }
  return { bills, amendments, missing }
}
