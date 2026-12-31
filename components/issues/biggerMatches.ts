import {
  BIGGER_BILLS,
  BiggerBill,
  BiggerMatch,
  Ending,
  DAYS_TO_SIGN,
  endingOf,
  InFinal,
  isConfirmed,
  MatchKind,
  matchesToShow,
  resultOf
} from "../../functions/src/shared/biggerBills"
import { flags, inDevelopment } from "../featureFlags"
import type { IssueKey } from "../getStarted/issues"
import { biggerBillHref, proposalHref } from "./address"
import { conferenceOn } from "./conferenceOn"
import { readWithLater } from "./histories"
import type { IssueConference } from "./types"
import { everyNumber, Proposal } from "./proposals"
import { sessionOver } from "./session"
import { readHomes } from "./sortedInto"

/**
 * Proposals inside bigger bills: what the pages show of the matches on file
 * (functions/src/shared/biggerBills). A match says two texts are alike. It is
 * no part of the Legislature's record, and nothing here changes where a
 * proposal stands.
 *
 * Server only: the file of matches is not sent to the browser, only what a
 * page shows of it.
 */

/** A bigger bill as every page names it. */
export type BiggerBillNow = Pick<
  BiggerBill,
  "court" | "key" | "name" | "versions" | "final"
> & {
  /** Null where its record could not be read. */
  ending: Ending | null
  conference: IssueConference | null
}

/** A match, with what came of it. */
export type MatchNow = BiggerMatch & {
  confirmed: boolean
  /** Null until there is a final text and it has been compared. */
  result: InFinal["result"] | null
}

/** A proposal's place in a bigger bill, for its own page. */
export type InBigger = {
  bill: BiggerBillNow
  match: MatchNow
  /** The page of what the bill would do about the proposal's issue. */
  href: string | null
  /** Whether that page lists everything the bill does about it. */
  whole: boolean
}

const shown = (bill: BiggerBill) => matchesToShow(bill, inDevelopment())

const withResult = (match: BiggerMatch): MatchNow => ({
  ...match,
  confirmed: isConfirmed(match),
  result: resultOf(match.places)
})

/** How it ended, read from its record each time a page is drawn. */
export async function readNow(bill: BiggerBill): Promise<BiggerBillNow> {
  const { court, key, name, versions, final } = bill
  const numbers = versions.map(version => version.bill)
  const ids = final ? [final, ...numbers] : numbers
  const [read, conference] = await Promise.all([
    readWithLater(court, ids).catch(() => null),
    conferenceOn(court, numbers)
  ])
  return {
    court,
    key,
    name,
    versions,
    final,
    ending:
      read &&
      endingOf(
        // Its own numbers first: what they lead to can lead further.
        [...ids, ...read.keys()].flatMap(id => {
          const { actions, lastDate } = read.get(id) ?? {}
          return actions
            ? [[id, { actions, lastDate: lastDate ?? undefined }]]
            : []
        }),
        sessionOver(court),
        sessionOver(court, Date.now() - DAYS_TO_SIGN * 86_400_000)
      ),
    conference
  }
}

/** The bigger bills a proposal is in, by any of its bill numbers, each with its
 * page under the first of the proposal's issues that has one. */
export async function loadInBigger(
  court: number,
  issues: readonly IssueKey[],
  ids: string[]
): Promise<InBigger[]> {
  if (!flags().biggerBills) return []
  return Promise.all(
    BIGGER_BILLS.filter(bill => bill.court === court).flatMap(bill =>
      shown(bill)
        .filter(match => ids.includes(match.proposal))
        .map(async match => {
          const issue = issues.find(issue => bill.issues[issue])
          return {
            bill: await readNow(bill),
            match: withResult(match),
            href: issue ? biggerBillHref(court, issue, bill.key) : null,
            whole: !!(issue && bill.issues[issue]?.whole)
          }
        })
    )
  )
}

/** The bigger bills a bill's proposal is in, and an issue it is in. */
export type BillInBigger = { issue: IssueKey; found: InBigger[] }

/** The same for a bill's own page, which has them where its proposal has no
 * page: one that no committee has heard. */
export async function loadBillInBigger(
  court: number,
  id: string
): Promise<BillInBigger | null> {
  if (!flags().biggerBills) return null
  const listed = BIGGER_BILLS.some(
    bill =>
      bill.court === court && shown(bill).some(match => match.proposal === id)
  )
  const issues = (listed && (await readHomes(court)).get(id)) || []
  return issues.length > 0
    ? { issue: issues[0], found: await loadInBigger(court, issues, [id]) }
    : null
}

/** A proposal in a short list, with its sections in the bigger bill. */
export type ListedMatch = {
  number: number
  title: string
  /** The proposal's bill numbers. */
  numbers: string[]
  href: string
  /** How it is like them: "similar" where no section shares wording. */
  kind: MatchKind
  sections: { branch: "House" | "Senate"; sections: string[] }[]
  confirmed: boolean
  result: InFinal["result"] | null
}

/** One bigger bill's proposals, on the page of an issue or a part of it. */
export type BiggerList = {
  key: string
  name: string
  ending: Ending | null
  href: string | null
  whole: boolean
  matches: ListedMatch[]
}

const listed = (
  court: number,
  issue: IssueKey,
  { versions }: BiggerBill,
  match: BiggerMatch,
  proposal: Proposal
): ListedMatch => ({
  number: match.number,
  title: proposal.title,
  numbers: proposal.numbers,
  href: proposalHref(court, proposal.id),
  kind: match.places.some(({ kind }) => kind === "shares")
    ? "shares"
    : "similar",
  sections: versions.flatMap(({ branch, bill }) => {
    const sections = match.places
      .filter(place => place.version === bill)
      .map(place => place.bigSection)
    return sections.length > 0 ? [{ branch, sections }] : []
  }),
  confirmed: isConfirmed(match),
  result: resultOf(match.places)
})

/** The proposals of a page's own that are in one bigger bill. One the issue
 * only heard, whose sub-issues are another's, is on that one's. */
export const matchesOn = (
  court: number,
  issue: IssueKey,
  bill: BiggerBill,
  proposals: Proposal[] | null
): ListedMatch[] =>
  shown(bill).flatMap(match => {
    const proposal = proposals?.find(
      p =>
        everyNumber(p).includes(match.proposal) &&
        (!p.under || p.under.some(place => place.issue === issue))
    )
    return proposal ? [listed(court, issue, bill, match, proposal)] : []
  })

/** The same for every bigger bill of the session that has any. */
export async function listBigger(
  court: number,
  issue: IssueKey,
  proposals: Proposal[] | null
): Promise<BiggerList[]> {
  if (!flags().biggerBills) return []
  const lists = await Promise.all(
    BIGGER_BILLS.filter(bill => bill.court === court).map(async bill => {
      const matches = matchesOn(court, issue, bill, proposals)
      if (matches.length === 0) return []
      const { key, name, issues } = bill
      return [
        {
          key,
          name,
          ending: (await readNow(bill)).ending,
          href: issues[issue] ? biggerBillHref(court, issue, key) : null,
          whole: !!issues[issue]?.whole,
          matches
        }
      ]
    })
  )
  return lists.flat()
}
