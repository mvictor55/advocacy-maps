import { TOPIC_KEYS } from "components/homepage/topicSubtopics"
import {
  ISSUES,
  issueValue,
  IssueValue,
  NO_ISSUE,
  OTHER_PART,
  readIssueValue,
  SORTED,
  subIssuesOf
} from "functions/src/shared"

/** The issue filter's choices, from the values the search index gives for the
 * bills found (functions/src/shared/issuePlaces.ts). */

/** A value the index gave, with how many of the bills found have it. */
export type Found = { value: string; count: number; isRefined: boolean }

export type Choice = {
  value: string
  names: IssueValue
  count: number
  chosen: boolean
  /** The choices under it: a topic's issues, an issue's parts. */
  under: Choice[]
}

/** Where a part comes in its issue's own list, for an issue whose bills are
 * sorted one by one: the bills that fit none last. A hearing of an earlier
 * session comes after those, and the parts of any other issue have no order
 * but by their bills. */
const placeInList = (issue: string, part: number) => {
  if (!SORTED.some(file => file.issue === issue)) return 0
  const at = subIssuesOf(issue).findIndex(s => s.id === part)
  return at >= 0 ? at : part === OTHER_PART ? 1000 : 1001
}

/**
 * The topics in the home page's order, each with its issues in theirs, and
 * each issue's parts in the order of its own list, or with the most bills
 * first. Only what the bills found are under is listed, and whatever is
 * chosen. The bills with no issue yet stand apart; null where there are none.
 */
export function issueTree(found: Found[]): {
  topics: Choice[]
  none: { count: number; chosen: boolean } | null
} {
  const byValue = new Map(found.map(f => [f.value, f]))
  const choice = (names: IssueValue, under: Choice[] = []): Choice => {
    const value = issueValue(names)
    const own = byValue.get(value)
    return {
      value,
      names,
      count: own?.count ?? 0,
      chosen: own?.isRefined ?? false,
      under
    }
  }
  const shown = (c: Choice) => byValue.has(c.value) || c.under.length > 0

  const parts = found.flatMap(({ value }) => {
    const names = readIssueValue(value)
    return names?.part === undefined ? [] : [choice(names)]
  })
  const none = byValue.get(NO_ISSUE)
  return {
    topics: TOPIC_KEYS.map(topic =>
      choice(
        { topic },
        ISSUES.filter(issue => issue.topic === topic)
          .map(({ key }) =>
            choice(
              { topic, issue: key },
              parts
                .filter(part => part.names.issue === key)
                .sort(
                  (a, b) =>
                    placeInList(key, a.names.part!) -
                      placeInList(key, b.names.part!) ||
                    b.count - a.count ||
                    a.names.part! - b.names.part!
                )
            )
          )
          .filter(shown)
      )
    ).filter(shown),
    none: none ? { count: none.count, chosen: none.isRefined } : null
  }
}

/** Whether something under a choice is chosen, however far down. */
export const chosenUnder = (choice: Choice): boolean =>
  choice.under.some(c => c.chosen || chosenUnder(c))

/**
 * The values chosen once one is pressed: taken off where it was on.
 * Otherwise it takes the place of whatever is over it or under it, since a
 * bill in either is found by the wider of the two: an issue chosen under a
 * chosen topic narrows the search to the issue, and a topic chosen over one
 * of its issues widens it again.
 */
export const press = (chosen: string[], value: string) =>
  chosen.includes(value)
    ? chosen.filter(v => v !== value)
    : [
        ...chosen.filter(
          v => !v.startsWith(`${value}/`) && !value.startsWith(`${v}/`)
        ),
        value
      ]
