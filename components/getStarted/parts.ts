import { placeFromSearch } from "components/issues/placeFromSearch"
import {
  goesBySubIssues,
  sortedBills,
  subIssueOf,
  subIssuesOf
} from "functions/src/shared"
import { billIdsOf, listIssueHearings } from "./hearings"
import { IssueKey, issueOf } from "./issues"

/** A part of an issue as the tour shows it, in an issue that goes by
 * sub-issues. */
export type TourPart = {
  id: number
  name: string
  covers?: string
  /** The bills under it that a committee has on an agenda. */
  billIds: string[]
  /** Those and the numbers they moved to, to follow. */
  numbers: string[]
}

/**
 * The parts of an issue that goes by sub-issues in a session, in the order of
 * their list, each with its bills. The bills that fit none ("Other") are not
 * among them: they can't be followed, and are nothing to choose by.
 */
export async function loadParts(
  issue: IssueKey,
  court: number
): Promise<TourPart[]> {
  const { own, also } = await listIssueHearings(issueOf(issue), court)
  const heard = billIdsOf([...own, ...also])
  const [placed, sorted] = await Promise.all([
    placeFromSearch(court, issue, heard),
    sortedBills(court, issue)
  ])
  return subIssuesOf(issue).map(({ id, name, covers }) => {
    const billIds = heard.filter(bill => placed.get(bill) === id)
    return {
      id,
      name,
      covers,
      billIds,
      numbers: Array.from(
        new Set([
          ...billIds,
          ...sorted.filter(s => s.part === id).map(s => s.id)
        ])
      )
    }
  })
}

/** Whether a number in the tour's address is a part of the issue, and not a
 * hearing: an old link can still name a hearing of an issue that has since
 * gone over to sub-issues. */
export const isPart = (court: number, issue: IssueKey | null, id: number) =>
  issue !== null &&
  goesBySubIssues(court, issue) &&
  subIssueOf(id)?.issue === issue
