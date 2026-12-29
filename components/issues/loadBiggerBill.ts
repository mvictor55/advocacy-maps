import {
  BIGGER_BILLS,
  BiggerChange,
  BiggerMatch,
  matchesToShow
} from "../../functions/src/shared/biggerBills"
import {
  runsOf,
  sharedStretches,
  Words,
  wordsOf
} from "../../functions/src/shared/biggerBills/compare"
import { billSections } from "../../functions/src/shared/biggerBills/text"
import { getBill } from "../db/bills"
import { isIssue, IssueKey } from "../getStarted/issues"
import { BiggerBillNow, ListedMatch, matchesOn, readNow } from "./biggerMatches"
import { readIssue } from "./catalog"

/** One change, with the proposals like it. */
export type ChangeNow = Omit<BiggerChange, "matches"> & {
  matches: ListedMatch[]
}

export type BiggerBillPageProps = {
  bill: BiggerBillNow
  issue: IssueKey
  whole: boolean
  changes: ChangeNow[]
  /** Whether anything on the page is shown that nobody has checked. */
  unchecked: boolean
}

/** What a bigger bill would do about an issue; null where nobody has read it
 * for that one. */
export async function loadBiggerBillPage(
  court: number,
  issue: string,
  key: string
): Promise<BiggerBillPageProps | null> {
  const bill = BIGGER_BILLS.find(b => b.court === court && b.key === key)
  const read = bill?.issues[issue]
  if (!bill || !read || !isIssue(issue)) return null
  const [now, { proposals }] = await Promise.all([
    readNow(bill),
    readIssue(court, issue)
  ])
  const matches = matchesOn(court, issue, bill, proposals)
  const changes = read.changes.map(change => ({
    ...change,
    matches: matches.flatMap(match => {
      // Of its sections, those this change is made in.
      const sections = match.sections.flatMap(({ branch, sections }) => {
        const here = sections.filter(section =>
          change[branch]?.sections.includes(section)
        )
        return here.length > 0 ? [{ branch, sections: here }] : []
      })
      const goes = change.matches?.includes(match.number) ?? sections.length > 0
      return goes ? [{ ...match, sections }] : []
    })
  }))
  return {
    bill: now,
    issue,
    whole: read.whole,
    changes,
    unchecked: matches.some(match => !match.confirmed)
  }
}

/** Some text, and whether the other text has the same words. */
export type Piece = { text: string; same: boolean }

/** Two sections as the review page sets them side by side. */
export type ReviewPlace = {
  place: BiggerMatch["places"][number]
  branch: "House" | "Senate"
  asBill: Piece[]
  inBigger: Piece[]
}

export type ReviewPageProps = {
  court: number
  bills: {
    bill: BiggerBillNow
    matches: (Omit<BiggerMatch, "places"> & {
      title: string
      places: ReviewPlace[]
    })[]
    lookedAt: {
      number: number
      proposal: string
      title: string
      version: string
      branch: "House" | "Senate"
      bigSection: string
      why: string
    }[]
  }[]
}

/** A text cut where its words begin and stop being the other's. */
function cut(text: string, { words, at }: Words, other: Words): Piece[] {
  const pieces: Piece[] = []
  let done = 0
  for (const [from, to] of sharedStretches(
    words,
    new Set(runsOf(other.words))
  )) {
    const [start, end] = [at[from][0], at[to - 1][1]]
    if (start > done)
      pieces.push({ text: text.slice(done, start), same: false })
    pieces.push({ text: text.slice(start, end), same: true })
    done = end
  }
  if (done < text.length) pieces.push({ text: text.slice(done), same: false })
  return pieces
}

/** Every match on file for a session with both texts, for a person to read.
 * Only the development site has the page. */
export async function loadReview(
  court: number
): Promise<ReviewPageProps | null> {
  const bigger = BIGGER_BILLS.filter(bill => bill.court === court)
  if (bigger.length === 0) return null
  const ids = new Set(
    bigger.flatMap(({ versions, matches, lookedAt }) => [
      ...versions.map(version => version.bill),
      ...lookedAt.map(pair => pair.proposal),
      ...matches.flatMap(({ proposal, places }) => [
        proposal,
        ...places.map(place => place.bill)
      ])
    ])
  )
  const read = new Map(
    await Promise.all(
      [...ids].map(async id => {
        const content = (await getBill(court, id))?.content
        return [
          id,
          {
            title: content?.Title?.trim() ?? "",
            sections: billSections(content?.DocumentText ?? "")
          }
        ] as const
      })
    )
  )
  const titleOf = (id: string) => read.get(id)?.title ?? ""
  const sectionOf = (id: string, number: string) =>
    read
      .get(id)
      ?.sections.find(section => section.number === number)
      ?.paragraphs.join("\n") ?? ""
  return {
    court,
    bills: await Promise.all(
      bigger.map(async bill => {
        const branchOf = (id: string) =>
          bill.versions.find(version => version.bill === id)!.branch
        return {
          bill: await readNow(bill),
          matches: matchesToShow(bill, true).map(match => ({
            ...match,
            title: titleOf(match.proposal),
            places: match.places.map(place => {
              const texts = [
                sectionOf(place.bill, place.section),
                sectionOf(place.version, place.bigSection)
              ]
              const [small, big] = texts.map(wordsOf)
              return {
                place,
                branch: branchOf(place.version),
                asBill: cut(texts[0], small, big),
                inBigger: cut(texts[1], big, small)
              }
            })
          })),
          lookedAt: bill.lookedAt.map(pair => ({
            ...pair,
            title: titleOf(pair.proposal),
            branch: branchOf(pair.version)
          }))
        }
      })
    )
  }
}
