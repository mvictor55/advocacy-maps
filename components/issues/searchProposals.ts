import { query } from "../getStarted/hearings"
import { ISSUES, IssueKey } from "../getStarted/issues"
import { IndexedHearing, issueHolds, toIndexed } from "./catalog"
import type { HearingRecord } from "./catalog"
import { readWithLater } from "./histories"
import { listProposals, Proposal } from "./proposals"

/**
 * A search across every issue: the proposals whose bills match some words.
 *
 * The words are looked for in the bill search the rest of the site uses, by
 * bill number, title and MAPLE's summary. Each bill found is then followed
 * to the proposal it is part of, under whatever number that proposal has now
 * (threads.ts), and to the hearing and the issue it was heard under. A bill
 * that never had a hearing is part of no proposal, so it is listed apart.
 */
export type ProposalHit = { proposal: Proposal; issueKey: IssueKey }

export type ProposalSearch = {
  /** The words searched for. */
  q: string
  hits: ProposalHit[]
  /** Bills that match and were not heard at any hearing an issue holds. */
  bills: { id: string; title: string }[]
  /** Whether more bills match than were read. */
  more: boolean
  /** The search could not be made just now. */
  failed: boolean
}

/** How many matching bills are followed to their proposals. */
const BILLS = 80

/** How many bills with no hearing are listed. */
const UNHEARD = 8

type Found = { number: string; title: string }

/**
 * The proposals that have any of the bills found, the best match first.
 * `heard` holds the hearings that heard those bills or the bills their
 * lineage leads to, and `bills` the histories of all of them.
 */
export function proposalsFound(
  found: string[],
  heard: IndexedHearing[],
  bills: Parameters<typeof listProposals>[1]
): ProposalHit[] {
  const at = new Map(found.map((id, i) => [id, i]))
  const placed = heard.flatMap(hearing => {
    const issue = ISSUES.find(i => issueHolds(i, hearing))
    return issue
      ? [
          {
            issueKey: issue.key,
            hearing: {
              ...hearing,
              billIds: hearing.billIds.filter(id => bills.has(id))
            }
          }
        ]
      : []
  })
  const issueOfHearing = new Map(placed.map(p => [p.hearing.id, p.issueKey]))
  const best = (p: Proposal) =>
    Math.min(...p.numbers.map(id => at.get(id) ?? Infinity))
  return listProposals(
    placed.map(p => p.hearing),
    bills
  )
    .filter(p => best(p) < Infinity)
    .sort((a, b) => best(a) - best(b))
    .map(proposal => ({
      proposal,
      issueKey: issueOfHearing.get(proposal.hearingId)!
    }))
}

export async function searchProposals(
  court: number,
  words: string
): Promise<ProposalSearch> {
  const q = words.trim().slice(0, 200)
  const none = { q, hits: [], bills: [], more: false, failed: false }
  if (!q) return none
  try {
    const [result] = await query<Found>([
      {
        collection: "bills",
        q,
        query_by: "numberVariants,title,summary",
        query_by_weights: "8,4,1",
        filter_by: `court:=${court}`,
        per_page: BILLS,
        include_fields: "number,title",
        // Every word is looked for; none is dropped to find more.
        drop_tokens_threshold: 0
      }
    ])
    const found = (result.hits ?? []).map(hit => hit.document)
    if (found.length === 0) return none
    const ids = found.map(bill => bill.number)
    const known = await readWithLater(court, ids)
    const [hearings] = await query<HearingRecord>([
      {
        collection: "hearings",
        q: "*",
        filter_by: `court:=${court} && billNumbers:=[${[
          ...new Set([...ids, ...known.keys()])
        ].join(",")}]`,
        per_page: 250,
        include_fields:
          "eventId,startsAt,committeeCode,committeeName,description,agendaTopics,billNumbers"
      }
    ])
    const hits = proposalsFound(
      ids,
      (hearings.hits ?? []).map(hit => toIndexed(hit.document)),
      known
    )
    const placed = new Set(hits.flatMap(hit => hit.proposal.numbers))
    return {
      q,
      hits,
      bills: found
        .filter(bill => !placed.has(bill.number))
        .slice(0, UNHEARD)
        .map(bill => ({ id: bill.number, title: bill.title.trim() })),
      more: result.found > found.length,
      failed: false
    }
  } catch {
    return { ...none, failed: true }
  }
}
