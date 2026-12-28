import { ISSUES, IssueKey } from "components/getStarted/issues"
import type { TopicKey } from "components/homepage/TopicChips"
import { issueHolds } from "components/issues/catalog"
import {
  namesOfHearing,
  namesSubject,
  plainName
} from "components/issues/hearingNames"

/**
 * A legislator's bills under MAPLE's issues, the way the issue pages place
 * bills: a bill is under an issue when one of the issue's hearings heard it
 * (components/issues/catalog.ts). A bill no such hearing has heard is under
 * none, and a bill heard under two issues is counted in both.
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
  /** How many of the legislator's bills the issue's hearings heard. */
  count: number
  /** The hearings that heard them and that have a plain name, or whose own
   * name says what they were about, the one with the most of the
   * legislator's bills first. Each is named as the issue's pages name it
   * (namesOfHearing), and hearings of one name are one entry, which opens
   * the one that heard the most. */
  hearings: { id: number; name: string; count: number }[]
}

export type BillsByIssue = {
  /** The issues with a bill of the legislator's, the one with the most
   * first. */
  issues: IssueBills[]
  /** The bills no issue's hearing has heard. */
  unplaced: number
}

export function groupBillsByIssue(
  billIds: string[],
  hearings: HeardAt[]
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
      if (!issueHolds(issue, hearing)) continue
      const here = new Set(hearing.billIds.filter(id => theirs.has(id)))
      if (here.size === 0) continue
      here.forEach(id => heard.add(id))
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
    return [
      {
        key: issue.key,
        topic: issue.topic,
        count: heard.size,
        hearings: Array.from(named, ([name, { id, bills }]) => ({
          id,
          name,
          count: bills.size
        })).sort((a, b) => b.count - a.count || a.id - b.id)
      }
    ]
  })
  return {
    issues: issues.sort((a, b) => b.count - a.count),
    unplaced: theirs.size - placed.size
  }
}
