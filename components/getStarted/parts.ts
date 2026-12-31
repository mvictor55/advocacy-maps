import { placeFromSearch } from "components/issues/placeFromSearch"
import { readHomes } from "components/issues/sortedInto"
import {
  coversOf,
  goesBySubIssues,
  sortedByNumber,
  subIssueOf,
  subIssuesOf
} from "functions/src/shared"
import {
  billIdsOf,
  listHearingsWith,
  listIssueHearings,
  TourHearing
} from "./hearings"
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
  /** Whether its bills can only be followed one by one. */
  apart?: true
}

/**
 * The bills that belong to an issue and that a committee has on an agenda:
 * what the issue's own committees took up, but for any bill whose sub-issues are
 * all another issue's, and what other committees took up that has a sub-issue of
 * this one. With them, the hearings that took them up.
 */
export async function listIssueBills(
  issue: IssueKey,
  court: number,
  /** Where the caller has asked for them already. */
  known?: Awaited<ReturnType<typeof listIssueHearings>>
): Promise<{ billIds: string[]; hearings: TourHearing[] }> {
  const [{ own }, homes] = await Promise.all([
    known ?? listIssueHearings(issueOf(issue), court),
    readHomes(court)
  ])
  const heard = new Set(billIdsOf(own))
  const missing = [...homes].flatMap(([id, own]) =>
    own.includes(issue) && !heard.has(id) ? [id] : []
  )
  const others =
    missing.length > 0 ? await listHearingsWith(court, missing) : []
  const isOwn = new Set(own.map(hearing => hearing.id))
  const taken = [
    ...own.map(hearing => ({
      hearing,
      ids: hearing.billIds.filter(id => homes.get(id)?.includes(issue) ?? true)
    })),
    ...others
      .filter(hearing => !isOwn.has(hearing.id))
      .map(hearing => ({
        hearing,
        ids: hearing.billIds.filter(id => homes.get(id)?.includes(issue))
      }))
  ].filter(({ ids }) => ids.length > 0)
  return {
    billIds: Array.from(new Set(taken.flatMap(({ ids }) => ids))),
    hearings: taken.map(({ hearing }) => hearing)
  }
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
  const { billIds: heard } = await listIssueBills(issue, court)
  const [placed, sorted, covers] = await Promise.all([
    placeFromSearch(court, issue, heard),
    sortedByNumber(court),
    coversOf()
  ])
  const numbersOf = new Map<number, string[]>()
  for (const [id, places] of sorted.places)
    for (const place of places)
      if (place.issue === issue)
        numbersOf.set(place.part, [...(numbersOf.get(place.part) ?? []), id])
  return subIssuesOf(issue).map(({ id, name, apart }) => {
    const billIds = heard.filter(bill => placed.get(bill)?.includes(id))
    return {
      id,
      name,
      covers: covers[id],
      apart,
      billIds,
      numbers: Array.from(new Set([...billIds, ...(numbersOf.get(id) ?? [])]))
    }
  })
}

/** Whether a number in the tour's address is a part of the issue, and not a
 * hearing: an old link can still name a hearing of an issue that has since
 * gone over to sub-issues. */
export const isPart = (court: number, issue: IssueKey | null, id: number) =>
  issue !== null && goesBySubIssues(court) && subIssueOf(id)?.issue === issue
