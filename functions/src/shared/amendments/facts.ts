import { GOVERNORS, Outcome } from "./history"
import type { Branch } from "./lists"

/**
 * The short facts of an amendment, and how they are written down: one line of
 * a list for each, its fields apart by a tab. The full text stays on the
 * Legislature's site (docs/amendments.md).
 */
export type AmendmentFacts = {
  /** "67", "428.1" for a further amendment to 428, or a consolidated
   * amendment's letter. */
  number: string
  title: string
  /** A member's full name, a committee's, or as much as the text gives. */
  sponsor: string
  /** Null where the record has none. */
  outcome: Outcome | null
  /** The day of the vote, from the bill's history. */
  date: string | null
  /** How many were "considered as one" with it, or the recorded vote. */
  together: number | null
  vote: readonly [yeas: number, nays: number] | null
  /** How often it was rewritten before the vote. */
  redraft: number | null
  /** The consolidated amendments that list it. */
  under: readonly string[]
  /** A bill number it is also printed under. */
  printed: string | null
  /** Whether that is a whole new text for the bill. */
  whole: boolean
  /** Whether its wording is in the bill, where that was compared and it has any
   * to look for. */
  inBill: InBill | null
}

/** All of an amendment's wording, which is at least 80% of it, or a part. */
export type InBill = "all" | "part" | "none"
const IN_BILL: Record<InBill, string> = { all: "y", part: "p", none: "n" }
const IS_IN_BILL: Record<string, InBill> = { y: "all", p: "part", n: "none" }

const LETTER: Record<Outcome, string> = {
  adopted: "a",
  rejected: "r",
  withdrawn: "w",
  consolidated: "c",
  laidAside: "l",
  ruledOut: "o",
  pending: "p"
}
const OUTCOME = Object.fromEntries(
  Object.entries(LETTER).map(([outcome, letter]) => [letter, outcome])
) as Record<string, Outcome>

export const writeFacts = (one: AmendmentFacts): string =>
  [
    one.number,
    one.title,
    one.sponsor,
    one.outcome ? LETTER[one.outcome] : "",
    one.date ?? "",
    one.vote ? one.vote.join("-") : one.together ?? "",
    one.redraft ?? "",
    one.under.join(","),
    `${one.printed ?? ""}${one.whole ? "*" : ""}`,
    one.inBill ? IN_BILL[one.inBill] : ""
  ]
    .map(field => String(field).replace(/\s+/g, " "))
    .join("\t")
    .trimEnd()

export function readFacts(line: string): AmendmentFacts {
  const [
    number,
    title = "",
    sponsor = "",
    outcome = "",
    date = "",
    votes = "",
    redraft = "",
    under = "",
    printed = "",
    inBill = ""
  ] = line.split("\t")
  const [yeas, nays] = votes.split("-").map(Number)
  return {
    number,
    title,
    sponsor,
    outcome: OUTCOME[outcome] ?? null,
    date: date || null,
    together: votes && nays === undefined ? yeas : null,
    vote: nays === undefined ? null : [yeas, nays],
    redraft: redraft ? Number(redraft) : null,
    under: under ? under.split(",") : [],
    printed: printed.replace("*", "") || null,
    whole: printed.endsWith("*"),
    inBill: IS_IN_BILL[inBill] ?? null
  }
}

/** Whether an amendment is a consolidated one: the House gives those letters. */
export const isConsolidated = ({ number }: Pick<AmendmentFacts, "number">) =>
  /^[A-Z]{1,2}$/.test(number) && number !== GOVERNORS

/** What a session's file holds (components/amendments/194.json). */
export type AmendmentFile = {
  /** The day they were collected. */
  collected: string
  /** By the bill they were filed to and the chamber, "S3178 Senate": a line for
   * each amendment. */
  lists: Record<string, string[]>
  /** Which lists a bill's page shows, and which it links to, where that isn't
   * only its own. */
  shown: Record<string, { lists: string[]; links: string[] }>
  /** By the number of a version that passed: which amendment added each of its
   * sections, or changed it (debates.ts), and each part of some: "42:3C" is
   * section 3C of the law that section 42 writes, "2:7004-0092" a line of the
   * budget. One that isn't here was in the committee's draft. */
  debates: Record<string, { list: string; sections: Record<string, string> }>
}

/** Where a section of a version that passed came from. */
export type CameFrom = {
  how: "draft" | "new" | "changed"
  /** The amendments it closely matches: one, or several where each wrote a part
   * of the section. None where no single one closely matches. */
  by: readonly string[]
  /** In the House, the member's amendment listed under that consolidated one
   * that closely matches it too. */
  member: string | null
}

/** "nB:293" for a new section that Consolidated Amendment B added, where
 * member's amendment 293 closely matches; "c" for a changed one that no single
 * amendment matches. */
/** "d" is for a part of a changed section that the draft has as it is. */
export const writeCameFrom = ({ how, by, member }: CameFrom) =>
  `${how[0]}${by.join(",")}${member ? `:${member}` : ""}`

export function readCameFrom(written: string | undefined): CameFrom {
  if (!written || written === "d") return { how: "draft", by: [], member: null }
  const [by, member] = written.slice(1).split(":")
  return {
    how: written[0] === "n" ? "new" : "changed",
    by: by ? by.split(",") : [],
    member: member ?? null
  }
}

export const listName = ({ bill, branch }: { bill: string; branch: Branch }) =>
  `${bill} ${branch}`
export const readListName = (name: string) => {
  const [bill, branch] = name.split(" ")
  return { bill, branch: branch as Branch }
}
