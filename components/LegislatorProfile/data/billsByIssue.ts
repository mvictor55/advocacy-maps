import { ISSUES, IssueKey } from "components/getStarted/issues"
import { OTHER_PART, subIssuesOf } from "functions/src/shared"
import type { TopicKey } from "components/homepage/TopicChips"
import { issueHolds } from "components/issues/catalog"
import type { Homes } from "components/issues/sortedInto"
import {
  namesOfHearing,
  namesSubject,
  plainName
} from "components/issues/hearingNames"

/**
 * A legislator's bills under MAPLE's issues, by what they would change: a bill
 * someone sorted is under the issue of each of its sub-issues, and any other is
 * under an issue when one of the issue's hearings heard it
 * (components/issues/catalog.ts). A bill no hearing has heard is under none.
 * One under two issues is counted in both, and once in each, however many of
 * its sub-issues it has.
 *
 * An issue that goes by sub-issues in the session names those its bills were
 * sorted into, and any other the hearings that heard them.
 */

/** A hearing and the bills on its agenda, as the catalog reads them. */
export type HeardAt = {
  id: number
  committee: string | null
  committeeCode: string | null
  label: string
  billIds: string[]
}

export type IssueBills = {
  key: IssueKey
  topic: TopicKey
  /** How many of the legislator's bills are under it. */
  count: number
  /** The parts of the issue they are under.
   *
   * Of an issue that goes by its hearings, those that heard them and that
   * have a plain name, or whose own name says what they were about, the one
   * with the most of the legislator's bills first. Each is named as the
   * issue's pages name it (namesOfHearing), and hearings of one name are one
   * entry, which opens the one that heard the most.
   *
   * Of one that goes by sub-issues, those with a bill of theirs, in the order
   * of the issue's own list, and last the bills that fit none (OTHER_PART,
   * with no name). */
  parts: { id: number; name: string | null; count: number }[]
  /** Whether the parts are sub-issues. */
  bySubIssues: boolean
}

/** The parts each bill is under, for each issue that goes by sub-issues. */
export type Sorted = Map<IssueKey, Map<string, number[]>>

export type BillsByIssue = {
  /** The issues with a bill of the legislator's, the one with the most
   * first. */
  issues: IssueBills[]
  /** The bills no issue's hearing has heard. */
  unplaced: number
}

export function groupBillsByIssue(
  billIds: string[],
  hearings: HeardAt[],
  /** Which parts each bill is under, for the issues that go by sub-issues in
   * the session (loadHearingsHeard.ts). */
  sorted: Sorted = new Map(),
  /** The issues of each bill someone sorted. */
  homes: Homes = new Map()
): BillsByIssue {
  const theirs = new Set(billIds)
  const placed = new Set<string>()
  const issues = ISSUES.flatMap((issue): IssueBills[] => {
    const heard = new Set<string>()
    const named = new Map<
      string,
      { id: number; most: number; bills: Set<string> }
    >()
    for (const hearing of hearings) {
      const holds = issueHolds(issue, hearing)
      const here = new Set(
        hearing.billIds.filter(
          id => theirs.has(id) && (homes.get(id)?.includes(issue.key) ?? holds)
        )
      )
      if (here.size === 0) continue
      here.forEach(id => heard.add(id))
      // Another committee's hearing is no part of the issue.
      if (!holds) continue
      const { name } = namesOfHearing(hearing)
      if (
        !name ||
        !(
          plainName(hearing.id) ||
          namesSubject(hearing.label, hearing.committee)
        )
      )
        continue
      const same = named.get(name)
      if (!same) {
        named.set(name, { id: hearing.id, most: here.size, bills: here })
        continue
      }
      here.forEach(id => same.bills.add(id))
      if (here.size > same.most) {
        same.id = hearing.id
        same.most = here.size
      }
    }
    if (heard.size === 0) return []
    heard.forEach(id => placed.add(id))
    const parts = sorted.get(issue.key)
    if (parts)
      return [
        {
          key: issue.key,
          topic: issue.topic,
          count: heard.size,
          parts: [
            ...subIssuesOf(issue.key).map(({ id, name }) => ({ id, name })),
            { id: OTHER_PART, name: null }
          ].flatMap(({ id, name }) => {
            const count = Array.from(heard).filter(bill =>
              parts.get(bill)?.includes(id)
            ).length
            return count > 0 ? [{ id, name, count }] : []
          }),
          bySubIssues: true
        }
      ]
    return [
      {
        key: issue.key,
        topic: issue.topic,
        count: heard.size,
        parts: Array.from(named, ([name, { id, bills }]) => ({
          id,
          name,
          count: bills.size
        })).sort((a, b) => b.count - a.count || a.id - b.id),
        bySubIssues: false
      }
    ]
  })
  return {
    issues: issues.sort((a, b) => b.count - a.count),
    unplaced: theirs.size - placed.size
  }
}
