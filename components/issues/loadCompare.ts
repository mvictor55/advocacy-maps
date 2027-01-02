import { omnibusOf } from "../../functions/src/shared/omnibus"
import { pieceKey, piecesOf } from "../../functions/src/shared/omnibus/pieces"
import { getBill } from "../db/bills"
import { flags } from "../featureFlags"
import { readWithLater } from "./histories"
import { versionsOf } from "./proposals"
import {
  compareTexts,
  DiffPart,
  TextComparison,
  wordChanges
} from "./textChanges"

/** A section of the comparison, as the page shows it. */
export type CompareSection =
  | { kind: "same"; number: string; fromNumber: string; text: string }
  | {
      kind: "changed"
      number: string
      fromNumber: string
      /** The words that differ; null where the texts are too long to mark,
       * and the later text is shown plain. */
      parts: DiffPart[] | null
      text: string
    }
  | { kind: "new"; number: string; text: string }
  | { kind: "removed"; fromNumber: string; text: string }

export type ComparePageProps = {
  court: number
  /** The proposal the comparison was opened from, by its first bill. */
  proposal: string
  from: { id: string; title: string }
  to: { id: string; title: string }
  counts: TextComparison["counts"]
  words: TextComparison["words"]
  sections: CompareSection[]
  /** What the later bill is called, for one that carries the proposal beside
   * others: its sections that have no match are left out. */
  carrier: string | null
}

/** A proposal's bill beside a bill that carries it: the sections that match
 * (functions/src/shared/omnibus/194/carried.ts), and its own that have none.
 * Null where the two don't. */
function compareCarried(
  court: number,
  from: { id: string; text: string },
  to: { id: string; text: string }
): Pick<ComparePageProps, "counts" | "words" | "sections" | "carrier"> | null {
  if (!flags().omnibusProposals) return null
  const { carried, carriers } = omnibusOf(court)
  const match = carried.find(
    ({ bill, version }) => bill === from.id && version === to.id
  )
  const carrier = carriers.find(({ versions, final }) =>
    [...versions, final].some(one => one?.bill === to.id)
  )
  if (!match || !carrier) return null
  const [mine, theirs] = [piecesOf(from.text), piecesOf(to.text)]
  const into = new Map(match.sections)
  const sections = mine.map((piece): CompareSection => {
    const fromNumber = pieceKey(piece)
    const number = into.get(fromNumber)
    const other = theirs.find(one => pieceKey(one) === number)
    if (number === undefined || !other)
      return { kind: "removed", fromNumber, text: piece.text }
    const parts = wordChanges(piece.text, other.text)
    return parts.every(({ kind }) => kind === "kept")
      ? { kind: "same", number, fromNumber, text: other.text }
      : { kind: "changed", number, fromNumber, parts, text: other.text }
  })
  const count = (kind: CompareSection["kind"]) =>
    sections.filter(section => section.kind === kind).length
  const wordsIn = (text: string) => text.split(/\s+/).filter(Boolean).length
  return {
    counts: {
      same: count("same"),
      changed: count("changed"),
      added: 0,
      removed: count("removed")
    },
    words: { from: wordsIn(from.text), to: wordsIn(to.text) },
    sections,
    carrier: carrier.name
  }
}

/** Past this many characters in the two texts together, the words that
 * differ are not marked: a budget's two versions would take the page down
 * with them. The sections are still matched and counted. */
const MARKED_UP_TO = 700_000

const textOf = (bill: { content?: { DocumentText?: string } } | undefined) =>
  bill?.content?.DocumentText ?? ""

/**
 * The comparison of two bills' texts, opened from a proposal's page. Null where
 * MAPLE lacks either text, or neither the proposal nor the record ties the two
 * and the one doesn't carry the other: the page compares the bills of one
 * proposal, those that lead from one to another, and one with a bill that
 * carries it, not any two bills.
 */
export async function loadComparePage(
  court: number,
  proposal: string,
  fromId: string,
  toId: string
): Promise<ComparePageProps | null> {
  const [bills, from, to] = await Promise.all([
    readWithLater(court, [proposal]),
    getBill(court, fromId),
    getBill(court, toId)
  ])
  const versions = versionsOf(bills, [])
  if (!bills.has(proposal)) return null
  const own = versions.numbersOf(proposal)
  const ties = [
    ...own.flatMap(id => [
      ...versions.movesInto(id),
      ...versions.movesFrom(id)
    ]),
    ...versions.billsBefore(own).flatMap(id => versions.movesInto(id))
  ]
  const tied =
    (own.includes(fromId) && own.includes(toId)) ||
    ties.some(
      tie =>
        (tie.from === fromId && tie.to === toId) ||
        (tie.from === toId && tie.to === fromId)
    )
  if (!from || !to || !textOf(from).trim() || !textOf(to).trim()) return null
  const page = {
    court,
    proposal: versions.leadOf(proposal),
    from: { id: fromId, title: from.content?.Title?.trim() ?? "" },
    to: { id: toId, title: to.content?.Title?.trim() ?? "" }
  }
  if (!tied) {
    const carried =
      own.includes(fromId) &&
      compareCarried(
        court,
        { id: fromId, text: textOf(from) },
        { id: toId, text: textOf(to) }
      )
    return carried ? { ...page, ...carried } : null
  }

  const compared = compareTexts(textOf(from), textOf(to))
  const marked = textOf(from).length + textOf(to).length <= MARKED_UP_TO
  const sections = compared.changes.map((change): CompareSection => {
    if (change.kind === "removed")
      return {
        kind: "removed",
        fromNumber: compared.from[change.from].number,
        text: compared.from[change.from].text
      }
    const section = compared.to[change.to]
    if (change.kind === "new")
      return { kind: "new", number: section.number, text: section.text }
    const earlier = compared.from[change.from]
    return change.kind === "same"
      ? {
          kind: "same",
          number: section.number,
          fromNumber: earlier.number,
          text: section.text
        }
      : {
          kind: "changed",
          number: section.number,
          fromNumber: earlier.number,
          parts: marked ? wordChanges(earlier.text, section.text) : null,
          text: section.text
        }
  })

  return {
    ...page,
    carrier: null,
    counts: compared.counts,
    words: compared.words,
    sections
  }
}
