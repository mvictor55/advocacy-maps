/**
 * The proposals of a session whose bills were compared once, with a script
 * (yarn group-bills), and saved here, a folder for each session.
 *
 * 194/together.ts is what the script writes: the proposals with more than one
 * bill, one to a line, and the pairs somebody told apart. Every other bill is a
 * proposal by itself. 194/apart.txt is what people edit.
 *
 * A later session's are worked out by a daily job, which stores each bill's on
 * the bill (functions/src/proposals).
 */

/** Two bills with nearly the same text that are two proposals. */
export type Apart = {
  bills: readonly [string, string]
  /** Who told them apart, and whether a person has checked it. */
  by: "person" | "ai"
  checked: boolean
  /** The name of the person who decided or checked it; null for neither. */
  who: string | null
  /** The day, as 2026-12-31. */
  on: string
  why: string
}

/** The same as a daily job stores it on each of the two. */
export type StoredApart = Omit<Apart, "bills"> & { bill: string }

export type SavedProposals = {
  /** Every bill of a proposal that has more than one, with all of them. */
  together: ReadonlyMap<string, readonly string[]>
  apart: readonly Apart[]
}

const FILES: Readonly<Record<number, () => Promise<{ default: string }>>> = {
  194: () => import("./194/together")
}

/** Whether a session's proposals are saved here, and not worked out daily. */
export const hasSavedProposals = (court: number) => court in FILES

/** What a line of apart.txt says; null for a note or an empty line. */
export function readApart(line: string): Apart | null {
  if (!line.trim() || line.startsWith("#")) return null
  const [pair, by, on, ...why] = line.split("|").map(part => part.trim())
  const [a, b, ...more] = pair.split(/\s+/)
  const decided = /^(person|ai)(?:(?:, checked)?: (\S+))?$/.exec(by ?? "")
  if (
    !/^[HS]\d+$/.test(a) ||
    !/^[HS]\d+$/.test(b ?? "") ||
    more.length > 0 ||
    !decided ||
    (decided[1] === "person" && !decided[2]) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(on ?? "") ||
    why.join("").length === 0
  )
    throw Error(`Not a pair of bills told apart: ${line}`)
  return {
    bills: [a, b],
    by: decided[1] as Apart["by"],
    checked: Boolean(decided[2]),
    who: decided[2] ?? null,
    on,
    why: why.join(" | ")
  }
}

/** The file the site reads: proposals first, then the pairs told apart. */
export const writeSaved = (
  proposals: readonly (readonly string[])[],
  apart: readonly string[]
) => `// Written by yarn group-bills from the bills' texts and apart.txt. Don't edit it.
// prettier-ignore
export default ${JSON.stringify(
  [
    ...proposals.filter(p => p.length > 1).map(p => p.join(" ")),
    ...apart.filter(line => readApart(line))
  ].join("\n")
)}
`

export function readSaved(text: string): SavedProposals {
  const together = new Map<string, readonly string[]>()
  const apart: Apart[] = []
  for (const line of text.split("\n")) {
    if (line.includes("|")) apart.push(readApart(line)!)
    else if (line) {
      const bills = line.split(" ")
      bills.forEach(id => together.set(id, bills))
    }
  }
  return { together, apart }
}

const NONE: SavedProposals = { together: new Map(), apart: [] }
const read = new Map<number, Promise<SavedProposals>>()

/** A session's saved proposals, read once; none for a session without. */
export function savedProposals(court: number): Promise<SavedProposals> {
  const load = FILES[court]
  if (!load) return Promise.resolve(NONE)
  let saved = read.get(court)
  if (!saved) {
    saved = load().then(file => readSaved(file.default))
    read.set(court, saved)
    // One that could not be fetched is asked for again next time.
    saved.catch(() => read.delete(court))
  }
  return saved
}

/** A bill as its proposal is read from it. */
export type Grouped = {
  id: string
  /** The bills of its proposal, itself among them, by number: as the daily job
   * stored them, or as saved here (`addProposals`). */
  proposal?: readonly string[] | null
}

/** The bills of the proposal a bill is in: itself alone where nothing says
 * otherwise. */
export const proposalOf = (bill: Grouped): readonly string[] =>
  bill.proposal && bill.proposal.length > 0 ? bill.proposal : [bill.id]

/** Gives each of some bills of a session its proposal, where that is saved
 * here. */
export async function addProposals<B extends Grouped>(
  court: number,
  bills: Iterable<B>
): Promise<void> {
  if (!hasSavedProposals(court)) return
  const { together } = await savedProposals(court)
  for (const bill of bills) bill.proposal = together.get(bill.id) ?? [bill.id]
}

/** The bills of a bill's proposal, by its number and what is stored on it. */
export async function numbersWith(
  court: number,
  id: string,
  stored?: readonly string[] | null
): Promise<readonly string[]> {
  const bill: Grouped = { id, proposal: stored }
  await addProposals(court, [bill])
  return proposalOf(bill)
}
