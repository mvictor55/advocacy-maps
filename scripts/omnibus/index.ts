import { execFileSync } from "child_process"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs"
import { join } from "path"
import {
  Carrier,
  omnibusOf,
  Check,
  insideOf
} from "../../functions/src/shared/omnibus"
import {
  Answer,
  decide,
  Pair
} from "../../functions/src/shared/omnibus/decided"
import {
  asksAi,
  CLOSE_FROM,
  closest,
  MATCHES_FROM,
  otherValues,
  Piece,
  pieceKey,
  piecesOf,
  readPieces
} from "../../functions/src/shared/omnibus/pieces"
import { isProposal } from "../../functions/src/shared/proposals/group"
import { BillText, readBills } from "./readBills"

/**
 * Finds the proposals inside the bills that carry others
 * (functions/src/shared/omnibus/194/carriers.ts). docs/omnibus.md has the steps.
 *
 *     yarn omnibus find 194 --out /tmp/omnibus
 *
 * sets every bill of the session beside each of them, section by section, and
 * writes the matches that the rule doesn't settle, and that AI hasn't judged, to
 * to-judge.txt there. An agent answers as llm/carried_proposal_guide.md says, and
 * the answers go in 194/ai.tsv here. Then
 *
 *     yarn omnibus save 194 --out /tmp/omnibus
 *
 * writes functions/src/shared/omnibus/194/carried.ts from the matches, ai.tsv
 * and what people have said of them (people.txt).
 *
 *     yarn omnibus laws 194 --out /tmp/omnibus
 *
 * writes the laws that the proposals inside carriers would change, for their
 * pages (components/issues/laws). It reads the bills through
 * Firestore's public REST API, and writes nothing else.
 */

/** `inRead`: in a section that was read for the issue a carrier was read for. */
type Found = Pair & { score: number; inRead: boolean }

/** Other printings of the carriers, which hold much of the same by nature. */
const DRAFTS: Record<number, readonly string[]> = {
  194: [
    // the economic development bill
    "H5386",
    "S3178",
    "H5562",
    "H5527",
    // the supplemental budget
    "H4601",
    "S2655",
    "H4429"
  ]
}
/** Budgets, which carry proposals and aren't ones. */
const BUDGET =
  /\bmaking (?:certain )?appropriations\b|needs of the commonwealth/i

/** Sections to look at beside those of the proposals a carrier was read for. */
const ALSO: Record<string, readonly string[]> = {
  // The definition of "Gateway municipality", which housing programs go by.
  S3228: ["14"]
}

/** The sections of a carrier's text that are compared, where it was read for
 * one issue; null for all of them. A bill that matches one that is read, in
 * any carrier, is then set beside the whole of each. */
const sectionsRead = (carrier: Carrier, bill: string) =>
  carrier.readFor === null
    ? null
    : new Set([
        ...insideOf(omnibusOf(carrier.court), carrier).flatMap(({ texts }) =>
          (texts[bill]?.sections ?? []).map(section => section.split(":")[0])
        ),
        ...(ALSO[bill] ?? [])
      ])

const lines = (path: string) =>
  readFileSync(path, "utf8")
    .split("\n")
    .filter(line => line.trim() && !line.startsWith("#"))

const readAnswers = (court: number): Answer[] =>
  lines(join(__dirname, String(court), "ai.tsv"))
    .slice(1)
    .map(line => {
      const [bill, section, version, other, answer, why, differs] =
        line.split("\t")
      if (!["yes", "no", "unsure"].includes(answer))
        throw Error(`ai.tsv: no answer in "${line}"`)
      return {
        bill,
        section,
        version,
        other,
        answer: answer as Answer["answer"],
        why,
        differs: differs ?? ""
      }
    })

const readChecks = (court: number): Check[] =>
  lines(join(__dirname, String(court), "people.txt")).map(line => {
    const [bill, version, holds, by, on, why] = line
      .split("|")
      .map(part => part.trim())
    if (
      !["yes", "no"].includes(holds) ||
      !by ||
      !/^\d{4}-\d\d-\d\d$/.test(on) ||
      (holds === "no" && !why)
    )
      throw Error(`people.txt: can't read "${line}"`)
    return { bill, version, holds: holds === "yes", by, on, why: why ?? "" }
  })

/** Every section of a bill that is like one of a carrier's text. */
function compare(court: number, bills: BillText[]): Found[] {
  const { carriers } = omnibusOf(court)
  const ids = new Map<string, number>()
  const byId = new Map(bills.map(bill => [bill.id, bill]))
  const big = carriers.flatMap(carrier =>
    [...carrier.versions, ...(carrier.final ? [carrier.final] : [])].map(
      ({ bill }) => {
        const text = byId.get(bill)?.text
        if (!text) throw Error(`MAPLE has no text for ${bill}`)
        return {
          bill,
          pieces: readPieces(text, ids),
          read: sectionsRead(carrier, bill)
        }
      }
    )
  )
  const not = new Set([...big.map(({ bill }) => bill), ...DRAFTS[court]])
  return bills.flatMap(({ id, title, type, text }) => {
    if (not.has(id) || BUDGET.test(title) || !isProposal(type, title) || !text)
      return []
    const mine = readPieces(text, ids)
    const found = big.map(({ bill, pieces, read }) => ({
      bill,
      read,
      all: closest(mine, pieces)
    }))
    const inRead = (read: Set<string> | null, { other }: { other: Piece }) =>
      !read || read.has(other.section)
    const carried = found.some(({ read, all }) =>
      all.some(one => one.score >= MATCHES_FROM && inRead(read, one))
    )
    return found.flatMap(({ bill, read, all }) =>
      all
        .filter(one => carried || inRead(read, one))
        .map(({ piece, other, score }) => ({
          inRead: inRead(read, { other } as { other: Piece }),
          bill: id,
          section: pieceKey(piece),
          version: bill,
          other: pieceKey(other),
          of: mine.length,
          asks: asksAi({ piece, other }),
          values:
            score >= MATCHES_FROM
              ? otherValues(piece, other).map(
                  ({ mine, theirs }): [string, string] => [theirs, mine]
                )
              : [],
          score
        }))
    )
  })
}

/** The law a section changes, as AI is told of it. */
function lawOf({ change }: Piece): string {
  if (!change) return "none"
  const { of, chapter, sections, isNew } = change.law
  const law = of === "GL" ? "General Laws" : of
  if (!chapter) return `${law}, a new chapter`
  const at = sections.length > 0 ? `, section ${sections.join(", ")}` : ""
  return `${law} chapter ${chapter}${isNew ? ", a new section" : at}`
}

/** With more than this many characters, a bill is not shown whole. */
const LONG = 14_000
const clip = (text: string, most: number) =>
  text.length > most ? `${text.slice(0, most)} […cut]` : text

/** Matches laid out for an agent to judge: each bill, then its sections beside
 * the carrier's, with the laws of both. */
function toJudge(pairs: Pair[], bills: BillText[]): string {
  const textOf = (id: string) => bills.find(bill => bill.id === id)!.text
  const read = new Map<string, Piece[]>()
  const pieceOf = (id: string, key: string) => {
    if (!read.has(id)) read.set(id, piecesOf(textOf(id)))
    return read.get(id)!.find(piece => pieceKey(piece) === key)!
  }
  const groups = new Map<string, Pair[]>()
  for (const pair of pairs) {
    const key = `${pair.bill} and ${pair.version}`
    groups.set(key, [...(groups.get(key) ?? []), pair])
  }
  return Array.from(groups, ([key, own]) => {
    const text = textOf(own[0].bill)
    return [
      `\n==================== ${key} (${own.length} pairs)`,
      clip(text, text.length > LONG ? 3000 : LONG),
      ...own.flatMap(({ bill, section, version, other }) => {
        const [small, big] = [pieceOf(bill, section), pieceOf(version, other)]
        return [
          `\n-- PAIR ${bill} section ${section} / ${version} section ${other}`,
          `laws: ${bill}: ${lawOf(small)} | ${version}: ${lawOf(big)}`,
          `[${bill} ${section}] ${clip(small.text, 7000)}`,
          `[${version} ${other}] ${clip(big.text, 7000)}`
        ]
      })
    ].join("\n")
  }).join("\n")
}

const isMatch = ({ score }: Found) => score >= MATCHES_FROM

/** Some of a list at random, the same each time it is asked. */
function some<T>(list: readonly T[], count: number, seed = 194): T[] {
  const left = [...list]
  const next = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31
  return Array.from({ length: Math.min(count, left.length) }, () =>
    left.splice(Math.floor(next() * left.length), 1)
  ).flat()
}

function save(court: number, found: Found[]) {
  const answers = readAnswers(court)
  const checks = readChecks(court)
  const all = decide(
    found.filter(isMatch).map(({ score, inRead, ...pair }) => pair),
    answers,
    checks
  )
  // Only now is it known which of a carrier's sections really have a bill's
  // change. A carrier read for one issue is not searched for the rest.
  const at = ({ bill, version }: Pick<Pair, "bill" | "version">, other = "") =>
    [bill, version, other].join(" ")
  const read = new Set(
    found
      .filter(pair => pair.inRead && isMatch(pair))
      .map(pair => at(pair, pair.other))
  )
  const onSubject = new Set(
    all.carried
      .filter(one => one.sections.some(([, other]) => read.has(at(one, other))))
      .map(({ bill }) => bill)
  )
  const carried = all.carried.filter(({ bill }) => onSubject.has(bill))
  const aside = all.carried.filter(({ bill }) => !onSubject.has(bill))
  const path = join(
    __dirname,
    `../../functions/src/shared/omnibus/${court}/carried.ts`
  )
  const source = `import type { Carried, Check } from "../types"

/**
 * What the bills that carry others have of the session's proposals, by fixed
 * rule (../pieces.ts), without what AI or a person ruled out.
 *
 * Written by \`yarn omnibus save ${court}\`: don't change it by hand.
 */
export const carried: readonly Carried[] = ${JSON.stringify(carried)}

/** What people said of them (scripts/omnibus/${court}/people.txt). */
export const checks: readonly Check[] = ${JSON.stringify(checks)}
`
  writeFileSync(path, source)
  execFileSync("npx", ["prettier", "--write", path])
  const unsure = all.ruledOut.filter(({ unsure }) => unsure)
  console.log(
    [
      `${carried.length} bills are in a carrier's text.`,
      `AI or a person ruled out ${all.ruledOut.length} sections; AI was unsure of ${unsure.length} of them.`,
      `AI hasn't judged ${all.unseen.length}. They count as no match.`,
      `Left aside, as no part of what a carrier was read for: ${
        aside
          .map(
            one =>
              `${one.bill} in ${one.version} (${one.sections.length} of ${one.of})`
          )
          .join(", ") || "none"
      }`
    ].join("\n")
  )
}

/** The laws that the sections of each proposal with a page of its own change, by
 * the same fixed rule, written as in scripts/bill-laws/194.tsv. */
function saveLaws(court: number, bills: Map<string, string>) {
  const laws = omnibusOf(court)
    .inside.filter(({ page }) => page)
    .map(({ key, texts }) => [
      key,
      Object.fromEntries(
        Object.entries(texts).map(([version, { sections }]) => {
          const pieces = piecesOf(bills.get(version) ?? "").filter(
            ({ section, inner }) =>
              sections.includes(section) ||
              sections.includes(`${section}:${inner}`)
          )
          return [version, lawsOf(pieces)]
        })
      )
    ])
  const path = join(__dirname, "../../components/issues/laws/inside.json")
  writeFileSync(path, JSON.stringify(Object.fromEntries(laws)))
  execFileSync("npx", ["prettier", "--write", path])
}

const lawsOf = (pieces: Piece[]) => {
  const [changes, repeals] = [new Set<string>(), new Set<string>()]
  for (const { inner, text, change } of pieces) {
    if (!change) continue
    const { of, chapter, sections, isNew } = change.law
    if (!chapter) {
      changes.add(`${of} a new chapter`)
      continue
    }
    const added =
      inner ?? /(?:\n|["“:–—-]\s?)Section (\d+[A-Z]*)[.:]/.exec(text)?.[1]
    const named = isNew ? [`${added ?? "a-new-section"} (new)`] : sections
    const into = change.words || change.strikes ? changes : repeals
    if (named.length === 0) into.add(`${of} ${chapter}`)
    for (const section of named) into.add(`${of} ${chapter}:${section}`)
  }
  return {
    changes: Array.from(changes),
    repeals: Array.from(repeals).filter(law => !changes.has(law))
  }
}

async function main() {
  const args = process.argv.slice(2)
  const at = args.indexOf("--out")
  const folder = at < 0 ? null : args.splice(at, 2)[1]
  const [command, session] = args
  const court = Number(session)
  if (!folder || !court || !["find", "save", "laws"].includes(command))
    throw Error("Use: find <session> --out <folder>, or save or laws the same")
  mkdirSync(folder, { recursive: true })
  const kept = join(folder, `found-${court}.json`)
  if (command === "save") {
    if (!existsSync(kept)) throw Error("Run find first, with the same folder")
    return save(court, JSON.parse(readFileSync(kept, "utf8")))
  }
  const bills = await readBills(folder, court)
  if (command === "laws")
    return saveLaws(
      court,
      new Map(bills.map(({ id, text }) => [id, text] as const))
    )
  const found = compare(court, bills)
  const matches = found.filter(isMatch)
  const close = found.filter(pair => !isMatch(pair))
  const judged = new Set(
    readAnswers(court).map(a =>
      [a.bill, a.section, a.version, a.other].join(" ")
    )
  )
  const asked = matches.filter(({ asks }) => asks)
  const left = asked.filter(
    a => !judged.has([a.bill, a.section, a.version, a.other].join(" "))
  )
  writeFileSync(kept, JSON.stringify(found, null, 1))
  writeFileSync(join(folder, "to-judge.txt"), toJudge(left, bills))
  const percent = (share: number) => `${Math.floor(share * 100)}%`
  console.log(
    `${matches.length} sections match. The rule settles ${
      matches.length - asked.length
    }. Of the other ${asked.length}, AI has ${
      left.length
    } still to judge: ${folder}/to-judge.txt`
  )
  console.log(
    `${close.length} are from ${percent(CLOSE_FROM)} up and under ${percent(
      MATCHES_FROM
    )}, which is no match. Ten at random:`
  )
  for (const { bill, section, version, other, score } of some(close, 10))
    console.log(
      `  ${bill} section ${section}, ${version} section ${other}: ${percent(
        score
      )}`
    )
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
