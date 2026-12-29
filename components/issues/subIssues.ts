import {
  coversMany,
  goesBySubIssues,
  MANY_SUBJECTS,
  OTHER_PART,
  opensTo,
  placeOfAny,
  showsRecord,
  subIssueOf,
  subIssuesOf
} from "../../functions/src/shared"
import { IssueKey, issueOf } from "../getStarted/issues"
import type { PartId } from "./address"
import type { Proposal } from "./proposals"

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
  /** Other issues' parts that bear on this one (`seeAlso` in
   * functions/src/shared/issues.ts), with no count: this page does not read
   * their bills. */
  related: { id: number; issue: IssueKey; name: string }[]
  /** The proposals its committees heard that are mainly about something else,
   * by what that is; only in an issue whose pages show the record. */
  elsewhere?: ElsewhereEntry[]
  /** How many are here by MAPLE's choice (Proposal's `chosen`), which are in
   * none of the counts above. */
  chosen: number
}

/** Proposals in an issue's list that are mainly about another. */
export type ElsewhereEntry = {
  /** The other issue; null for bills that cover many subjects, which are in
   * no issue's part. */
  issue: IssueKey | null
  count: number
  /** The other issue's parts they are in, where this page opens to them. */
  parts: { part: PartId; name?: string; count: number }[]
}

/** Where a proposal's page is: under the issue it was sorted into and its part
 * there or, where nobody has sorted it, under the issue of the committee that
 * heard it. `owner` is that issue, and `hearingId` the hearing, which is the
 * part in a session that goes by hearings. */
export const placeOfProposal = async (
  court: number,
  owner: IssueKey,
  { numbers, hearingId }: Pick<Proposal, "numbers" | "hearingId">,
  titleOf: (id: string) => string
): Promise<{ issue: IssueKey; part: PartId }> => {
  if (!goesBySubIssues(court)) return { issue: owner, part: hearingId }
  const place = await placeOfAny(
    court,
    numbers.map(id => ({ id, title: titleOf(id) }))
  )
  if (place) return place
  for (const id of numbers)
    if (await coversMany(court, id))
      return { issue: owner, part: MANY_SUBJECTS }
  return { issue: owner, part: null }
}

/**
 * An issue's proposals, each with the part it is under (`under`). A proposal
 * is under a sub-issue if any of its bill numbers is.
 *
 * An issue also lists what its committees heard that is sorted under another
 * issue, each with where its page is.
 */
export const sortProposals = (
  court: number,
  key: IssueKey,
  proposals: Proposal[],
  titleOf: (id: string) => string
): Promise<Proposal[]> =>
  Promise.all(
    proposals.map(async proposal => ({
      ...proposal,
      under: await placeOfProposal(court, key, proposal, titleOf)
    }))
  )

/** What an issue lists that is mainly about something else, the most first.
 * Bills that cover many subjects are last, being about no one thing. */
export function elsewhereIn(
  key: IssueKey,
  sorted: Proposal[]
): ElsewhereEntry[] {
  const groups = new Map<IssueKey | null, Proposal[]>()
  for (const proposal of sorted) {
    const { under, chosen } = proposal
    if (!under || chosen) continue
    const about = under.part === MANY_SUBJECTS ? null : under.issue
    if (about === key) continue
    groups.set(about, [...(groups.get(about) ?? []), proposal])
  }
  return [...groups]
    .map(([issue, proposals]): ElsewhereEntry => {
      const count = (part: PartId) =>
        proposals.filter(({ under }) => under!.part === part).length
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

/** An issue's parts, for the menu beside its pages. `sorted` is null where
 * its proposals could not be sorted. */
export function subIssueMenu(
  key: IssueKey,
  sorted: Proposal[] | null
): SubIssueMenuRead {
  const count = (part: number | null) =>
    (sorted ?? []).filter(
      ({ under }) => under?.issue === key && under.part === part
    ).length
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
    related: (issueOf(key).seeAlso ?? []).flatMap(part => {
      const found = subIssueOf(part)
      return found ? [{ id: part, issue: found.issue, name: found.name }] : []
    }),
    ...(showsRecord(key) && sorted
      ? { elsewhere: elsewhereIn(key, sorted) }
      : {})
  }
}

/** An issue's parts as its pages list them: its sub-issues in the order of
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
