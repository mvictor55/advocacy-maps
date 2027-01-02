import {
  BillOf,
  isKind,
  kindOfProposal,
  MANY_SUBJECTS,
  ONE_PERSON,
  OTHER_PART,
  opensTo,
  placesOfAll,
  showsRecord,
  subIssueOf,
  subIssuesOf
} from "../../functions/src/shared"
import { IssueKey, issueOf } from "../getStarted/issues"
import type { PartId } from "./address"
import {
  everyNumber,
  isOnePerson,
  isUnder,
  Proposal,
  SortedUnder
} from "./proposals"

/**
 * The sub-issues of an issue that goes by them in a session
 * (functions/src/shared/subIssues.ts), and which of its proposals go under
 * each.
 */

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
  /** Other issues' sub-issues that bear on this one (`seeAlso` in
   * functions/src/shared/issues.ts), with no count: this page does not read
   * their bills. */
  related: { id: number; issue: IssueKey; name: string }[]
  /** The proposals its committees heard that have no sub-issue here, by the
   * issues whose sub-issues they have; only in an issue whose pages show the
   * record. */
  elsewhere?: ElsewhereEntry[]
  /** How many are here because a person at MAPLE chose (Proposal's `chosen`),
   * which are in none of the counts above. */
  chosen: number
  /** How many are about one named person, and so have no sub-issue. */
  onePerson: number
  /** How many are in any of its sub-issues, each counted once: one can have two
   * of its sub-issues. */
  own: number
}

/** Proposals in an issue's list whose sub-issues are another's. One with
 * sub-issues of two others is in the entry of each. */
export type ElsewhereEntry = {
  /** The other issue; null for bills that cover many subjects, which are in
   * no issue's sub-issue. */
  issue: IssueKey | null
  count: number
  /** The other issue's sub-issues they are in, where this page opens to
   * them. */
  parts: { part: PartId; name?: string; count: number }[]
}

/** Every sub-issue of a proposal: those of its bills and of the versions before
 * it, which it carries on. One with none is under the issue of its committee
 * (`owner`), if that is any one's: as a bill that covers many subjects, as one
 * about one person, or as one nobody has sorted. */
export const placesOfProposal = async <Owner extends IssueKey | null>(
  court: number,
  owner: Owner,
  proposal: Pick<Proposal, "numbers" | "earlier">,
  billOf: BillOf
): Promise<(Omit<SortedUnder, "issue"> & { issue: IssueKey | Owner })[]> => {
  const all = {
    own: proposal.numbers,
    earlier: proposal.earlier.flatMap(({ numbers }) => numbers)
  }
  const kind = await kindOfProposal(court, all, billOf)
  if (kind)
    return [
      { issue: owner, part: kind === "many" ? MANY_SUBJECTS : ONE_PERSON }
    ]
  const places = await placesOfAll(
    court,
    everyNumber(proposal).map(id => ({ title: "", ...billOf(id), id }))
  )
  return places.length > 0 ? places : [{ issue: owner, part: null }]
}

/** Whether a proposal is an omnibus proposal: it touches more than one
 * sub-issue, or covers so many subjects that it has none. MAPLE's own line, for
 * now (docs/maple-3-guide.md). */
export const isOmnibus = (
  places: readonly { id?: PartId; part?: PartId }[]
): boolean => {
  const parts = new Set(places.map(({ id, part }) => id ?? part))
  return (
    parts.has(MANY_SUBJECTS) ||
    [...parts].filter(part => part && subIssueOf(part)).length > 1
  )
}

/** An issue's proposals, each with its sub-issues (`under`), whichever issue
 * those are of. */
export const sortProposals = (
  court: number,
  key: IssueKey,
  proposals: Proposal[],
  billOf: BillOf
): Promise<Proposal[]> =>
  Promise.all(
    proposals.map(async proposal => ({
      ...proposal,
      under: await placesOfProposal(court, key, proposal, billOf)
    }))
  )

/** What an issue lists that has no sub-issue of its own, by the issues whose
 * sub-issues it has, the most first. Bills that cover many subjects are last,
 * having none. */
export function elsewhereIn(
  key: IssueKey,
  sorted: Proposal[]
): ElsewhereEntry[] {
  const groups = new Map<IssueKey | null, Proposal[]>()
  for (const proposal of sorted) {
    const { under, chosen } = proposal
    if (!under || chosen || isUnder(proposal, key) || isOnePerson(proposal))
      continue
    const issues = new Set(
      under.map(({ issue, part }) => (part === MANY_SUBJECTS ? null : issue))
    )
    for (const issue of issues)
      groups.set(issue, [...(groups.get(issue) ?? []), proposal])
  }
  return [...groups]
    .map(([issue, proposals]): ElsewhereEntry => {
      const count = (part: PartId) =>
        proposals.filter(proposal => isUnder(proposal, issue ?? key, part))
          .length
      return {
        issue,
        count: proposals.length,
        parts:
          issue && opensTo(key, issue)
            ? [
                ...subIssuesOf(issue).map(({ id, name }) => ({
                  part: id as PartId,
                  name,
                  count: count(id)
                })),
                { part: OTHER_PART, count: count(OTHER_PART) }
              ].filter(part => part.count > 0)
            : []
      }
    })
    .sort(
      (a, b) =>
        Number(a.issue === null) - Number(b.issue === null) || b.count - a.count
    )
}

/** An issue's sub-issues, for the menu beside its pages. `sorted` is null where
 * its proposals could not be sorted. */
export function subIssueMenu(
  key: IssueKey,
  sorted: Proposal[] | null
): SubIssueMenuRead {
  const count = (part: number | null) =>
    (sorted ?? []).filter(proposal => isUnder(proposal, key, part)).length
  return {
    entries: subIssuesOf(key).map(({ id, issue, name }) => ({
      id,
      issue,
      name,
      count: count(id)
    })),
    other: count(OTHER_PART),
    unsorted: sorted && count(null),
    chosen: (sorted ?? []).filter(({ chosen }) => chosen).length,
    onePerson: (sorted ?? []).filter(isOnePerson).length,
    own: (sorted ?? []).filter(proposal => isUnder(proposal, key)).length,
    related: (issueOf(key).seeAlso ?? []).flatMap(part => {
      const found = subIssueOf(part)
      return found ? [{ id: part, issue: found.issue, name: found.name }] : []
    }),
    ...(showsRecord(key) && sorted
      ? { elsewhere: elsewhereIn(key, sorted) }
      : {})
  }
}

/** An issue's sub-issues as its pages list them: in the order of
 * their own list, whatever each holds, since one with no bills yet can be
 * followed; then the bills that fit none and those not sorted yet, where there
 * are any. */
export const listParts = ({
  entries,
  other,
  unsorted
}: SubIssueMenuRead): { part: PartId; name?: string; count: number }[] => [
  ...entries.map(({ id, name, count }) => ({ part: id, name, count })),
  ...(other > 0 ? [{ part: OTHER_PART, count: other }] : []),
  ...(unsorted ? [{ part: null, count: unsorted }] : [])
]
