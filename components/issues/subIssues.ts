import {
  placeBills,
  PRIOR_COURT,
  SUB_ISSUES,
  SubIssue,
  subIssueOf,
  usesSubIssues
} from "../../functions/src/shared"
import { isIssue, IssueKey, issueOf } from "../getStarted/issues"
import type { IndexedHearing } from "./catalog"
import { readTitles } from "./histories"
import type { Proposal } from "./proposals"
import type { ThreadBill } from "./threads"

/**
 * The sub-issues of a session from the 195th on: the standing list
 * (functions/src/shared/subIssues.ts), and which of an issue's proposals go
 * under each.
 */

/** The sub-issues under an issue, in the order the list has them. */
export const subIssuesUnder = (key: string) =>
  SUB_ISSUES.filter(s => s.issue === key)

/** Another issue's sub-issues that bear on this one: those drawn from the
 * hearings other committees held on it (getStarted/issues.ts). Each has one
 * page, under its own issue, so it is one thing to follow. */
export const relatedSubIssues = (key: string): SubIssue[] => {
  const also = isIssue(key) ? issueOf(key).also ?? [] : []
  return SUB_ISSUES.filter(
    s => s.issue !== key && s.from.some(id => also.includes(id))
  )
}

export const subIssueHref = (
  court: number,
  subIssue: Pick<SubIssue, "issue" | "id">
) => `/issues/${court}/${subIssue.issue}/${subIssue.id}`

/** Where a hearing's subject goes on in a later session; null where the list
 * has nothing drawn from it, or the session is one that goes by hearings. */
export const goesOnAs = (court: number, hearingId: number) =>
  (usesSubIssues(court) && subIssueOf(hearingId)) || null

/** A sub-issue as its issue's menu lists it. */
export type SubIssueEntry = {
  id: number
  issue: IssueKey
  name: string
  /** How many proposals are under it. */
  count: number
}

export type SubIssueMenuRead = {
  entries: SubIssueEntry[]
  /** Another issue's, with no count: this page does not read their bills. */
  related: Omit<SubIssueEntry, "count">[]
  /** How many of the issue's proposals are under none. */
  unsorted: number
}

/** The bills heard last session at the hearings an issue's sub-issues were
 * drawn from, by hearing. */
async function heardLastSession(
  among: SubIssue[],
  listHearings: (court: number) => Promise<IndexedHearing[]>
) {
  const from = new Set(among.flatMap(s => s.from))
  const hearings = (await listHearings(PRIOR_COURT)).filter(h => from.has(h.id))
  const titles = await readTitles(
    PRIOR_COURT,
    hearings.flatMap(h => h.billIds)
  )
  return new Map(
    hearings.map(h => [
      h.id,
      h.billIds.map(id => ({ id, title: titles.get(id)?.title ?? "" }))
    ])
  )
}

/** The sub-issue of each proposal, by the bill that carries it. A proposal is
 * under one if any of its bill numbers is. */
export async function placeProposals(
  court: number,
  key: string,
  proposals: Proposal[],
  bills: Map<string, ThreadBill>,
  listHearings: (court: number) => Promise<IndexedHearing[]>
): Promise<Map<string, number>> {
  const among = subIssuesUnder(key)
  if (proposals.length === 0 || among.length === 0) return new Map()
  const placed = placeBills(
    court,
    proposals.flatMap(p =>
      p.numbers.map(id => ({ id, title: bills.get(id)?.title ?? "" }))
    ),
    await heardLastSession(among, listHearings),
    among
  )
  return new Map(
    proposals.flatMap(proposal => {
      const found = proposal.numbers.map(id => placed.get(id)).find(Boolean)
      return found === undefined ? [] : [[proposal.billId, found] as const]
    })
  )
}

export function subIssueMenu(
  key: string,
  proposals: Proposal[],
  placed: Map<string, number>
): SubIssueMenuRead {
  const counts = new Map<number, number>()
  for (const { billId } of proposals) {
    const id = placed.get(billId)
    if (id !== undefined) counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return {
    entries: subIssuesUnder(key).map(({ id, issue, name }) => ({
      id,
      issue,
      name,
      count: counts.get(id) ?? 0
    })),
    related: relatedSubIssues(key).map(({ id, issue, name }) => ({
      id,
      issue,
      name
    })),
    unsorted: proposals.filter(p => !placed.has(p.billId)).length
  }
}
