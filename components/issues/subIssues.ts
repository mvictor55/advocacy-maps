import {
  goesBySubIssues,
  homeOfAny,
  issueOfCommittee,
  isSorted,
  OTHER_PART,
  partOf,
  placeUnder,
  PRIOR_COURT,
  SUB_ISSUES,
  SubIssue,
  subIssueFrom,
  subIssuesOf
} from "../../functions/src/shared"
import { isIssue, IssueKey, issueOf } from "../getStarted/issues"
import { hearingHref, partHref } from "./address"
import type { IndexedHearing } from "./catalog"
import { namesOfHearing } from "./hearingNames"
import { readTitles } from "./histories"
import type { Proposal } from "./proposals"
import type { ThreadBill } from "./threads"

/**
 * The sub-issues of an issue that goes by them in a session
 * (functions/src/shared/subIssues.ts), and which of its proposals go under
 * each.
 */

/** Whether an issue's bills in a session go by a list sorted one by one: its
 * own or, in a new session, last session's. Its pages then say so, and where
 * to write about a bill in the wrong place. */
export const sortedByHand = (court: number, key: string) =>
  goesBySubIssues(court, key) &&
  (isSorted(court, key) || isSorted(PRIOR_COURT, key))

/** Where a hearing's subject goes on in a later session; null where no
 * sub-issue stands for it, or the issue goes by its hearings there too. */
export const goesOnAs = (court: number, hearingId: number) => {
  const found = subIssueFrom(hearingId)
  return found && goesBySubIssues(court, found.issue) ? found : null
}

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
  /** How many of the issue's proposals somebody looked at and put under none
   * (OTHER_PART). */
  other: number
  /** How many nobody has looked at. Null where that could not be told. */
  unsorted: number | null
  /** Other issues' parts that bear on this one, with no count: this page does
   * not read their bills. */
  related: {
    href: string
    issue: IssueKey
    name: string
    /** When a hearing was held, in milliseconds: two can have one name. */
    startsAt?: number
  }[]
}

/** The bills heard last session at some hearings, by hearing. */
const heardLastSession =
  (listHearings: (court: number) => Promise<IndexedHearing[]>) =>
  async (ids: number[]) => {
    const from = new Set(ids)
    const hearings = (await listHearings(PRIOR_COURT)).filter(h =>
      from.has(h.id)
    )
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

/** Where a proposal's page is under the issue it belongs to: its part there
 * or, where that issue goes by its hearings, the hearing that heard it. */
export const underHome = async (
  court: number,
  issue: IssueKey,
  { numbers, hearingId }: Proposal,
  titleOf: (id: string) => string
): Promise<Proposal["under"]> => ({
  issue,
  part: goesBySubIssues(court, issue)
    ? (await partOf(
        court,
        issue,
        numbers.map(id => ({ id, title: titleOf(id) }))
      )) ?? null
    : hearingId
})

/** The proposals of an issue that goes by its hearings, those sorted under
 * another issue each with where its page is (`under`). */
export const markHomes = (
  court: number,
  key: string,
  proposals: Proposal[],
  titleOf: (id: string) => string
): Promise<Proposal[]> =>
  Promise.all(
    proposals.map(async proposal => {
      const home = await homeOfAny(
        court,
        proposal.numbers.map(id => ({ id, title: titleOf(id) }))
      )
      return home && home !== key
        ? {
            ...proposal,
            under: await underHome(court, home, proposal, titleOf)
          }
        : proposal
    })
  )

/**
 * An issue's proposals, each with the part it is under (`under`). A proposal
 * is under a sub-issue if any of its bill numbers is.
 *
 * An issue also lists what its committees heard that is sorted under another
 * issue, and the proposals of any hearings other committees held on it
 * (`also`), which are under the issue of the committee that heard them unless
 * someone sorted them here.
 */
export async function sortProposals(
  court: number,
  key: IssueKey,
  proposals: Proposal[],
  {
    bills,
    held,
    listHearings
  }: {
    bills: Map<string, ThreadBill>
    /** The hearings the issue holds. */
    held: IndexedHearing[]
    listHearings: (court: number) => Promise<IndexedHearing[]>
  }
): Promise<Proposal[]> {
  const titled = (ids: string[]) =>
    ids.map(id => ({ id, title: bills.get(id)?.title ?? "" }))
  const placed = await placeUnder(
    court,
    key,
    titled(proposals.flatMap(p => p.numbers)),
    heardLastSession(listHearings)
  )
  const hearings = new Map(held.map(h => [h.id, h]))
  return Promise.all(
    proposals.map(async (proposal): Promise<Proposal> => {
      const part = proposal.numbers
        .map(id => placed.get(id))
        .find(found => found !== undefined)
      if (part !== undefined)
        return { ...proposal, under: { issue: key, part } }
      const titleOf = (id: string) => bills.get(id)?.title ?? ""
      const home = await homeOfAny(court, titled(proposal.numbers))
      if (home && home !== key)
        return {
          ...proposal,
          under: await underHome(court, home, proposal, titleOf)
        }
      const owners = proposal.hearings.map(id => ({
        id,
        issue: issueOfCommittee(hearings.get(id)?.committeeCode)
      }))
      const other = owners.find(({ issue }) => issue !== null)
      if (!other?.issue || owners.some(({ issue }) => issue === key))
        return { ...proposal, under: { issue: key, part: null } }
      return {
        ...proposal,
        under: {
          issue: other.issue,
          part: goesBySubIssues(court, other.issue)
            ? (await partOf(court, other.issue, titled(proposal.numbers))) ??
              null
            : other.id
        }
      }
    })
  )
}

/** Other issues' parts that bear on an issue: the sub-issues that stand for
 * the hearings other committees held on it or near it (`also` and `seeAlso`
 * in getStarted/issues.ts) or, where those issues go by their hearings, the
 * hearings. Each has one page, under its own issue, so it is one thing to
 * follow. */
function relatedParts(
  court: number,
  key: IssueKey,
  listed: IndexedHearing[]
): SubIssueMenuRead["related"] {
  const { also: on = [], seeAlso: near = [] } = issueOf(key)
  const also = [...on, ...near]
  const later = SUB_ISSUES.filter(
    s =>
      s.issue !== key &&
      goesBySubIssues(court, s.issue) &&
      s.from.some(id => also.includes(id))
  ).map(({ id, issue, name }) => ({
    href: partHref(court, issue, id),
    issue,
    name
  }))
  const hearings = also.flatMap(id => {
    const hearing = listed.find(h => h.id === id)
    const issue = issueOfCommittee(hearing?.committeeCode)
    const name = hearing && namesOfHearing(hearing).name
    return hearing && issue && name && !goesBySubIssues(court, issue)
      ? [
          {
            href: hearingHref(court, issue, id),
            issue,
            name,
            startsAt: hearing.startsAt
          }
        ]
      : []
  })
  return [...later, ...hearings]
}

/** An issue's parts, for the menu beside its pages. `sorted` is null where
 * its proposals could not be sorted, and `hearings` are the session's. */
export function subIssueMenu(
  court: number,
  key: IssueKey,
  sorted: Proposal[] | null,
  hearings: IndexedHearing[]
): SubIssueMenuRead {
  const count = (part: number | null) =>
    (sorted ?? []).filter(
      ({ under }) => under?.issue === key && under.part === part
    ).length
  return {
    entries: subIssuesOf(key).map(({ id, issue, name }: SubIssue) => ({
      id,
      issue,
      name,
      count: count(id)
    })),
    other: count(OTHER_PART),
    unsorted: sorted && count(null),
    related: isIssue(key) ? relatedParts(court, key, hearings) : []
  }
}
