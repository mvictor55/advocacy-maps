import { IssueKey, isIssue, issueOf, ISSUES, IssueTopic } from "./issues"

/**
 * Where a bill is among the issues, for the bill search's issue filter: its
 * topic, its issue and its part of the issue.
 *
 * Finding it can take a bill's hearings and its earlier numbers, so a daily
 * job works it out for every bill (functions/src/billIssues) and stores it on
 * the bill as `issuePlaces`: an empty list for a bill under no issue, and no
 * field on one not looked at yet. The search index holds a bill's places as
 * values made of keys and numbers alone. The website supplies the words, so
 * a name can be changed without building the index again.
 */

/** One place a bill has. */
export type IssuePlace = {
  issue: IssueKey
  /** Its part of the issue, by number: a hearing's or, where the issue goes by
   * sub-issues in the bill's session, a sub-issue's (subIssues.ts) or
   * OTHER_PART. Null for a bill not sorted yet, for one the issue only lists,
   * whose part is under another, and for one another committee heard that was
   * sorted into an issue still going by its own hearings. */
  part: number | null
}

/** The value of a bill that was looked at and is under no issue. */
export const NO_ISSUE = "none"

/** What a filter value stands for: a topic, an issue of it, or a part of an
 * issue. */
export type IssueValue = {
  topic: IssueTopic
  issue?: IssueKey
  part?: number
}

export const issueValue = ({ topic, issue, part }: IssueValue) =>
  [topic, issue, part].filter(level => level !== undefined).join("/")

/** Reads a value back; null for `NO_ISSUE` and for one that names no issue or
 * topic of ours, as an old link's could once an issue has been changed. */
export function readIssueValue(value: string): IssueValue | null {
  const [topic, issue, part, ...rest] = value.split("/")
  if (rest.length > 0) return null
  if (issue === undefined)
    return ISSUES.some(i => i.topic === topic)
      ? { topic: topic as IssueTopic }
      : null
  if (!isIssue(issue) || issueOf(issue).topic !== topic) return null
  if (part === undefined) return { topic, issue }
  return /^\d+$/.test(part) ? { topic, issue, part: Number(part) } : null
}

/**
 * The values the search index has for a bill: each topic, issue and part it
 * is under, so that choosing any of the three finds it, or `NO_ISSUE`.
 *
 * Nothing at all for a bill whose places have not been worked out. That is
 * how the bill search tells which sessions the issue filter covers
 * (components/search/bills/issueIndex.ts): one it has values for. No
 * session is named here or there, so an earlier one joins once its bills are
 * placed.
 */
export function issueValues(
  places: readonly { issue: string; part: number | null }[] | undefined
): string[] | undefined {
  if (!places) return undefined
  const values = places.flatMap(({ issue: key, part }) => {
    // One stored under an issue since taken off the list.
    if (!isIssue(key)) return []
    const { topic } = issueOf(key)
    return [
      issueValue({ topic }),
      issueValue({ topic, issue: key }),
      ...(part === null ? [] : [issueValue({ topic, issue: key, part })])
    ]
  })
  return values.length > 0 ? [...new Set(values)] : [NO_ISSUE]
}

/** Every bill whose places have been worked out has one of these. */
export const TOP_VALUES: readonly string[] = [
  ...new Set(ISSUES.map(({ topic }) => issueValue({ topic }))),
  NO_ISSUE
]

/**
 * Goes into the index's version (bills/search.ts), which does not see what
 * `issueValues` does: raise the number when it changes what it gives. The
 * issues and their topics are in it, so moving an issue to another topic
 * builds the index again by itself; changing a name does not.
 */
export const issueValuesVersion = `1:${ISSUES.map(
  ({ topic, key }) => `${topic}/${key}`
).join()}`
