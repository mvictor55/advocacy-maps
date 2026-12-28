import { goesBySubIssues, subIssueOf } from "../../functions/src/shared"
import { getBill } from "../db/bills"
import { loadDoc } from "../db/common"
import { hearingLabel } from "../getStarted/hearings"
import { isIssue } from "../getStarted/issues"
import { PartId, readPart } from "./address"
import { agendaBills } from "./grouping"
import type { HearingDoc } from "./load"
import { HearingPageProps, issueOfHearing } from "./loadHearing"
import { findProposal } from "./loadThread"
import {
  compareTexts,
  DiffPart,
  TextComparison,
  wordChanges
} from "./textChanges"
import { lineageRefs } from "./threads"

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
  issue: HearingPageProps["issue"]
  /** The part of the issue the proposal is under, with no name for a hearing
   * the committee gave none, the bills that fit no sub-issue and those not
   * sorted yet. */
  part: { id: PartId; name: string | null; isHearing: boolean }
  /** The thread the comparison was opened from, by its first bill heard. */
  thread: string
  from: { id: string; title: string }
  to: { id: string; title: string }
  counts: TextComparison["counts"]
  words: TextComparison["words"]
  sections: CompareSection[]
}

/** Past this many characters in the two texts together, the words that
 * differ are not marked: a budget's two versions would take the page down
 * with them. The sections are still matched and counted. */
const MARKED_UP_TO = 700_000

const textOf = (bill: { content?: { DocumentText?: string } } | undefined) =>
  bill?.content?.DocumentText ?? ""

/** The comparison by its address, whose part is a hearing or a sub-issue, or
 * whatever once named the proposal's part (loadThread.ts). */
export async function loadCompareAt(
  court: number,
  issueId: string,
  segment: string,
  thread: string,
  fromId: string,
  toId: string
): Promise<ComparePageProps | null> {
  const asked = readPart(segment)
  if (asked === undefined) return null
  if (!isIssue(issueId) || !goesBySubIssues(court, issueId))
    return asked
      ? loadComparePage(court, issueId, asked, thread, fromId, toId)
      : null
  const at = (await findProposal(court, issueId, thread))?.page
  if (!at) return null
  const page = await loadComparePage(
    court,
    issueId,
    at.eventId,
    at.billId,
    fromId,
    toId
  )
  return (
    page && {
      ...page,
      part: {
        id: at.part,
        name: (at.part && subIssueOf(at.part)?.name) || null,
        isHearing: false
      }
    }
  )
}

/**
 * The comparison of two bills' texts, opened from a thread's page. Null
 * where the hearing isn't the issue's, the thread's bill wasn't heard
 * there, MAPLE lacks either text, or the record doesn't tie the two bills:
 * the page compares what a thread ties, not any two bills.
 */
export async function loadComparePage(
  court: number,
  issueId: string,
  eventId: number,
  thread: string,
  fromId: string,
  toId: string
): Promise<ComparePageProps | null> {
  const doc = (await loadDoc(`events/hearing-${eventId}`)) as
    | HearingDoc
    | undefined
  if (!doc) return null
  const issue = issueOfHearing(
    court,
    issueId,
    eventId,
    doc.content?.HearingHost?.CommitteeCode ?? null
  )
  if (!issue) return null
  if (!agendaBills(doc.content?.HearingAgendas).some(b => b.id === thread))
    return null

  const [from, to] = await Promise.all([
    getBill(court, fromId),
    getBill(court, toId)
  ])
  if (!from || !to || !textOf(from).trim() || !textOf(to).trim()) return null
  const names = (bill: typeof from, other: string) =>
    (bill.history ?? []).some(h => lineageRefs(h.Action).includes(other))
  if (!names(from, toId) && !names(to, fromId)) return null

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
    issue,
    part: {
      id: eventId,
      isHearing: true,
      name:
        hearingLabel(
          (doc.content?.HearingAgendas ?? []).map(a => a.Topic ?? ""),
          doc.content?.Description ?? undefined
        ) || null
    },
    thread,
    from: { id: fromId, title: from.content?.Title?.trim() ?? "" },
    to: { id: toId, title: to.content?.Title?.trim() ?? "" },
    counts: compared.counts,
    words: compared.words,
    sections
  }
}
