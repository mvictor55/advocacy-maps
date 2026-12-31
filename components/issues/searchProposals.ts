import { query } from "../getStarted/hearings"
import { homesOf, issuesHolding, ThreadBill } from "../../functions/src/shared"
import type { IssueKey } from "../getStarted/issues"
import { IndexedHearing, issueOfCommittee, toIndexed } from "./catalog"
import type { HearingRecord } from "./catalog"
import { readWithLater } from "./histories"
import { everyNumber, listProposals, Proposal } from "./proposals"
import { searchesFor } from "./searchWords"
import type { Homes } from "./sortedInto"
import { placesOfProposal } from "./subIssues"

/**
 * A search across every issue: the proposals whose bills match some words.
 *
 * The words are looked for in the bill search the rest of the site uses, by
 * bill number and title, and then in MAPLE's summaries: the words typed,
 * without the small ones, and then the words that mean the same
 * (searchWords.ts). A summary is written by AI and mentions much that a bill
 * is not about, so what only a summary matches is kept apart. Each bill
 * found is then followed to its proposal's newest version (proposals.ts), to
 * the hearing that heard it, and to the issues of its sub-issues or, if nobody
 * sorted it, the hearing's.
 * A bill no committee has heard is under the issue of the committee that has
 * it; one no issue's committee has is listed apart.
 */
export type ProposalHit = {
  proposal: Proposal
  /** The issues of its sub-issues or, for one with none, the one that has
   * it. */
  issueKeys: IssueKey[]
  /** Whether a number or a title matched, and not a summary alone. */
  named: boolean
}

export type ProposalSearch = {
  /** The words searched for. */
  q: string
  hits: ProposalHit[]
  /** Bills whose number or title matches and that no issue holds, by a
   * hearing or by the committee that has them. */
  bills: { id: string; title: string }[]
  /** Whether more bills match than were read. */
  more: boolean
  /** The search could not be made just now. */
  failed: boolean
}

/** How many matching bills are followed to their proposals: by number or
 * title, and by summary. */
const NAMED = 80
const MENTIONED = 40

/** How many bills under no issue are listed. */
const UNPLACED = 8

type Found = { number: string; title: string }

/** The bills several searches found, each once, those of the first search
 * first. */
const billsOf = (results: { hits?: { document: Found }[] }[]) => {
  const seen = new Set<string>()
  return results
    .flatMap(result => result.hits ?? [])
    .map(hit => hit.document)
    .filter(bill => !seen.has(bill.number) && seen.add(bill.number))
}

/**
 * The proposals that have any of the bills found, the best match first.
 * `heard` holds the hearings that heard those bills or the bills their
 * lineage leads to, `bills` the histories of all of them, and `homes` the
 * issues of each that someone sorted.
 */
export function proposalsFound(
  court: number,
  found: string[],
  heard: IndexedHearing[],
  bills: Map<string, ThreadBill>,
  /** Of those found, the bills whose number or title matched. */
  named = new Set(found),
  homes: Homes = new Map()
): ProposalHit[] {
  const at = new Map(found.map((id, i) => [id, i]))
  const best = (p: Proposal) =>
    Math.min(...everyNumber(p).map(id => at.get(id) ?? Infinity))
  const issueOf = (id: string) =>
    heard
      .filter(hearing => hearing.billIds.includes(id))
      .flatMap(hearing => issuesHolding(hearing))[0]?.key ??
    issueOfCommittee(bills.get(id)?.committee)
  return listProposals(heard, bills, { others: found })
    .filter(p => best(p) < Infinity)
    .sort((a, b) => best(a) - best(b))
    .flatMap(proposal => {
      const numbers = everyNumber(proposal)
      const sorted = Array.from(
        new Set(numbers.flatMap(id => homes.get(id) ?? []))
      )
      const issueKeys =
        sorted.length > 0
          ? sorted
          : numbers.flatMap(id => issueOf(id) ?? []).slice(0, 1)
      return issueKeys.length > 0
        ? [{ proposal, issueKeys, named: numbers.some(id => named.has(id)) }]
        : []
    })
}

/** A proposal with its sub-issues, where they can be told. */
const withParts = async (
  court: number,
  hit: ProposalHit,
  bills: Map<string, ThreadBill>
): Promise<ProposalHit> => {
  const under = await placesOfProposal(
    court,
    hit.issueKeys[0],
    hit.proposal,
    id => bills.get(id)?.title ?? ""
  ).catch(() => undefined)
  return under ? { ...hit, proposal: { ...hit.proposal, under } } : hit
}

/** The issues each of some bills was sorted into, of those that were. */
async function homesAmong(
  court: number,
  bills: Map<string, ThreadBill>
): Promise<Homes> {
  const homes = new Map<string, IssueKey[]>()
  for (const { id, title } of bills.values()) {
    const own = await homesOf(court, { id, title })
    if (own.length > 0) homes.set(id, own)
  }
  return homes
}

export async function searchProposals(
  court: number,
  words: string
): Promise<ProposalSearch> {
  const q = words.trim().slice(0, 200)
  const none = { q, hits: [], bills: [], more: false, failed: false }
  // The words typed, then the words that mean the same.
  const asked = searchesFor(q)
  if (asked.length === 0) return none
  try {
    const search = {
      collection: "bills",
      filter_by: `court:=${court}`,
      include_fields: "number,title",
      // Every word is looked for; none is dropped to find more.
      drop_tokens_threshold: 0
    }
    const results = await query<Found>([
      ...asked.map(words => ({
        ...search,
        q: words,
        query_by: "numberVariants,title",
        query_by_weights: "8,4",
        // "rent" is not a misspelling of "sent".
        min_len_1typo: 6,
        per_page: NAMED
      })),
      ...asked.map(words => ({
        ...search,
        q: words,
        query_by: "summary",
        // The words themselves, not words that start or are spelled like them.
        prefix: false,
        num_typos: 0,
        per_page: MENTIONED
      }))
    ])
    const titles = results.slice(0, asked.length)
    const everyTitle = billsOf(titles)
    const byTitle = everyTitle.slice(0, NAMED)
    const named = new Set(byTitle.map(bill => bill.number))
    const found = [
      ...byTitle,
      ...billsOf(results.slice(asked.length))
        .filter(bill => !named.has(bill.number))
        .slice(0, MENTIONED)
    ]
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
    const matched = proposalsFound(
      court,
      ids,
      (hearings.hits ?? []).map(hit => toIndexed(hit.document)),
      known,
      named,
      await homesAmong(court, known)
    )
    const hits = await Promise.all(
      matched.map(hit => withParts(court, hit, known))
    )
    const placed = new Set(hits.flatMap(hit => everyNumber(hit.proposal)))
    return {
      q,
      hits,
      bills: byTitle
        .filter(bill => !placed.has(bill.number))
        .slice(0, UNPLACED)
        .map(bill => ({ id: bill.number, title: bill.title.trim() })),
      more:
        everyTitle.length > byTitle.length ||
        titles.some(result => result.found > (result.hits ?? []).length),
      failed: false
    }
  } catch {
    return { ...none, failed: true }
  }
}
