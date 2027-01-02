import {
  byNumber,
  isKind,
  ONE_PERSON,
  readVersions,
  ThreadBill,
  Versions
} from "../../functions/src/shared"
import type { IssueKey } from "../getStarted/issues"
import type { PartId } from "./address"
import type { IndexedHearing } from "./catalog"
import { BillFate, standingOfBill } from "./fates"
import { sameMeaning, withoutSmallWords } from "./searchWords"
import { petitionOf } from "./petition"
import type { SentTo } from "./record"
import type { Stage } from "./stage"
import { asPetition, End, Standing, STANDINGS, standingOf } from "./standing"

/**
 * The proposals under an issue, as one list a reader can search and filter.
 *
 * A proposal is the bills with the same text (functions/src/shared/proposals).
 * What it is called does not count, nor what replaced it: a new draft is a
 * proposal of its own. The list has each proposal once, at its newest version,
 * with the versions before it folded under it.
 */

/** A proposal by its bills. */
export type ProposalBills = {
  /** The first of its bills by number, which its page's address names. */
  id: string
  title: string
  /** Its bills, by number. */
  numbers: string[]
  /** Testimony on MAPLE across them, as the bills count it. */
  testimony: number
}

/** A sub-issue a proposal has, or the issue's place for those with none. */
export type SortedUnder = {
  issue: IssueKey
  part: PartId
  /** Whether a person checked it. */
  checked?: true
}

export type Proposal = ProposalBills & {
  /** The earliest hearing it was at, under any version, of those the list
   * read; null where there is none. */
  hearingId: number | null
  /** Its sub-issues, all equal, with the issue of each; or, for one that has
   * none, its committee's issue and what is said there instead
   * (placesOfProposal in subIssues.ts). */
  under?: SortedUnder[]
  /** The other issues whose committees heard it, whose pages the record puts
   * it on too (withPlaces, record.ts). */
  also?: IssueKey[]
  /** The other issues MAPLE chose to list it under as well (chosenIn in
   * functions/src/shared/issueRecord.ts). */
  alsoChosen?: IssueKey[]
  /** Whether that choice is why the list's own issue has it. */
  chosen?: true
  /** Whether the list's own issue has it for the committee that heard it or has
   * it. It has it for a sub-issue as well where one of `under` is the
   * issue's. */
  byCommittee?: true
  /** The furthest along of its bills, whose title names it. */
  billId: string
  /** Where each of its bills stands: they are decided one by one. */
  bills: BillFate[]
  /** How many bills it replaced, where they were two proposals or more, and how
   * many were attached to its bills. None for any other. */
  joined?: { replaced: number; attached: number }
  /** The versions before it, the nearest first: what it replaced or had
   * attached to it, and what those had. */
  earlier: ProposalBills[]
  /** The hearings it was at under any version, the earliest first. */
  hearings: number[]
  /** Every hearing it was at, whichever committee held it, and the committee
   * it was sent to where it has had none (record.ts); only in an issue whose
   * pages show the record. */
  heardBy?: number[]
  sentTo?: SentTo | null
  /** How far its furthest bill got, and how that one ended: what a list is
   * put in order by. */
  stage: Stage
  end: End | null
  /** Whether it is about one city, town or county (isLocal). */
  local: boolean
  /** Whether it is a city's or town's own request (functions/src/shared/
   * homeRule.ts), which the site labels "Home rule". */
  homeRule?: true
  /** The time of the latest action on its furthest bill; "" where none is
   * dated. */
  last: string
  /** Co-signs of the testimony on its bills, counted apart. */
  cosigns: number
}

/** Whether a proposal has a sub-issue of an issue, or that one alone. */
export const isUnder = (
  { under }: Pick<Proposal, "under">,
  issue: string,
  part?: PartId
) =>
  (under ?? []).some(
    place =>
      place.issue === issue &&
      (part === undefined ? !isKind(place.part) : place.part === part)
  )

/** Whether somebody sorted a proposal into an issue. */
export const isSorted = ({ under }: Pick<Proposal, "under">, issue: string) =>
  (under ?? []).some(
    place => place.issue === issue && place.part !== null && !isKind(place.part)
  )

/** Whether a proposal is about one named person, which the site labels "One
 * person". */
export const isOnePerson = ({ under }: Pick<Proposal, "under">) =>
  (under ?? []).some(({ part }) => part === ONE_PERSON)

/** Every bill of a proposal and of the versions before it. */
export const everyNumber = ({
  numbers,
  earlier
}: Pick<Proposal, "numbers" | "earlier">) =>
  Array.from(new Set([...numbers, ...earlier.flatMap(e => e.numbers)]))

/**
 * Whether a bill is about one place. Cities and towns ask the Legislature for
 * bills of their own (home rule petitions), and those pass far more often
 * than statewide bills do, so a list that mixes them puts a town's trust fund
 * ahead of the bills most readers came for.
 *
 * The Legislature lists the bills that belong to a city or town, and that
 * list is taken as it is. It leaves out some redrafts and Senate bills, so a
 * bill whose title names a city, a town or a county counts too. Neither
 * reads what the bill does.
 */
const PLACE =
  /\b(?:city|cities|town|towns)\b(?: known as the town)? of (?!the commonwealth|this commonwealth|massachusetts)[a-z]|\bcounty of [a-z]|\b(?:barnstable|berkshire|bristol|dukes|essex|franklin|hampden|hampshire|middlesex|nantucket|norfolk|plymouth|suffolk|worcester) county\b/i

export const isLocal = (bill: Pick<ThreadBill, "title" | "city">) =>
  Boolean(bill.city) || PLACE.test(bill.title)

/** Reads the versions of some bills, given the hearings read with them. */
export const versionsOf = (
  bills: Map<string, ThreadBill>,
  hearings: Pick<IndexedHearing, "billIds" | "startsAt">[],
  now = Date.now()
): Versions => {
  const heard = new Set(
    hearings.filter(h => h.startsAt < now).flatMap(h => h.billIds)
  )
  return readVersions(bills, { heard: id => heard.has(id), now })
}

/** A proposal's name and bills. */
export function proposalBills(
  versions: Versions,
  bills: ReadonlyMap<string, ThreadBill>,
  lead: string
): ProposalBills {
  // One MAPLE has no copy of has nothing to say, unless it is all there is.
  const all = versions.numbersOf(lead)
  const known = all.filter(id => bills.has(id))
  const numbers = known.length > 0 ? known : [...all]
  const titleOf = (id: string) => bills.get(id)?.title ?? ""
  return {
    id: lead,
    title:
      titleOf(versions.furthest(numbers)) ||
      (numbers.map(titleOf).find(Boolean) ?? ""),
    numbers,
    testimony: numbers.reduce((n, id) => n + (bills.get(id)?.testimony ?? 0), 0)
  }
}

/** Where a bill stands, as an initiative petition's own stands where it is
 * one. */
export function billFate(
  versions: Versions,
  bills: ReadonlyMap<string, ThreadBill>,
  id: string,
  now = Date.now()
): BillFate {
  const { stage, end, went } = versions.statusOf(id)
  return {
    id,
    ...asPetition(petitionOf(bills.get(id), now), stage, end),
    went
  }
}

/** A proposal as a list has it. */
export function toProposal(
  versions: Versions,
  bills: ReadonlyMap<string, ThreadBill>,
  lead: string,
  hearings: Pick<IndexedHearing, "id" | "startsAt" | "billIds">[],
  now = Date.now()
): Proposal {
  const own = proposalBills(versions, bills, lead)
  const earlier = versions
    .earlierOf(lead)
    .map(before => proposalBills(versions, bills, before))
  const all = new Set(everyNumber({ numbers: own.numbers, earlier }))
  const at = hearings
    .filter(hearing => hearing.billIds.some(id => all.has(id)))
    .sort((a, b) => a.startsAt - b.startsAt || a.id - b.id)
    .map(hearing => hearing.id)
  const billId = versions.furthest(own.numbers)
  const carrier = bills.get(billId)
  const fates = own.numbers.map(id => billFate(versions, bills, id, now))
  const { stage, end } = fates.find(({ id }) => id === billId)!
  const { replaced, attached } = versions.joinedIn(lead)
  const known = own.numbers.flatMap(id => bills.get(id) ?? [])
  return {
    ...own,
    billId,
    bills: fates,
    ...(replaced.length + attached.length > 0 && {
      joined: { replaced: replaced.length, attached: attached.length }
    }),
    earlier,
    hearingId: at[0] ?? null,
    hearings: at,
    stage,
    end,
    local: known.some(isLocal),
    ...(versions.isHomeRule(lead) && { homeRule: true as const }),
    last: carrier?.lastDate ?? "",
    cosigns: known.reduce((n, bill) => n + (bill.cosigns ?? 0), 0)
  }
}

/**
 * The proposals some hearings heard, with those of `others`: bills no hearing
 * here heard that belong in the list all the same. Each is listed at its
 * newest version, and one that went two ways is in both. The furthest along
 * come first and, among those level, the one acted on most recently.
 *
 * `bills` holds all of them, with the rest of their proposals and the versions
 * before and after (readWithLater, histories.ts). A bill on an agenda that
 * MAPLE has no copy of is listed by its number.
 */
export function listProposals(
  hearings: Pick<IndexedHearing, "id" | "startsAt" | "billIds">[],
  bills: Map<string, ThreadBill>,
  { now = Date.now(), others = [] }: { now?: number; others?: string[] } = {}
): Proposal[] {
  const versions = versionsOf(bills, hearings, now)
  const newest = new Set(
    [...hearings.flatMap(hearing => hearing.billIds), ...others].flatMap(
      versions.newestOf
    )
  )
  return [...newest]
    .sort(byNumber)
    .map(lead => toProposal(versions, bills, lead, hearings, now))
    .sort(furthestFirst)
}

export const standingOfProposal = (p: Pick<Proposal, "stage" | "end">) =>
  standingOf(p.stage, p.end)

/** By where they stand, the furthest along first, then the latest acted on. */
export const furthestFirst = (
  a: Pick<Proposal, "stage" | "end" | "last">,
  b: Pick<Proposal, "stage" | "end" | "last">
) =>
  STANDINGS.indexOf(standingOfProposal(a)) -
    STANDINGS.indexOf(standingOfProposal(b)) || b.last.localeCompare(a.last)

/** The words of a search, each to be found somewhere in a proposal. A bill
 * number is read however it is typed: "H.1234", "h 1234", "H1234". */
const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .replace(/\b([hs])\.?\s*(\d+)\b/g, "$1$2")
    .split(/[^a-z0-9]+/)
    .filter(Boolean)

/** What a search looks for: its words without the small ones, and the same
 * with the words that mean the same (searchWords.ts). */
const lookedFor = (words: string[]) =>
  [words, ...sameMeaning(words)]
    .map(withoutSmallWords)
    .filter(list => list.length > 0)

/** Whether some text has every word of one of the lists, each at the start
 * of a word. */
const hasEvery = (text: string, lists: string[][]) => {
  const own = wordsOf(text)
  return lists.some(list =>
    list.every(word => own.some(w => w.startsWith(word)))
  )
}

/** Whether a proposal's name, an earlier version's or one of their bill
 * numbers have every word of a search, or words that mean the same, each at
 * the start of a word. Small words are passed over, unless nothing else has
 * been typed yet: the list narrows as its reader types. */
export function matches(
  proposal: Pick<Proposal, "title" | "earlier" | "numbers">,
  text: string
) {
  const words = wordsOf(text)
  if (words.length === 0) return true
  const typed = withoutSmallWords(words).length > 0 ? [] : [words]
  return hasEvery(
    [
      proposal.title,
      ...proposal.earlier.map(before => before.title),
      ...everyNumber(proposal)
    ].join(" "),
    [...typed, ...lookedFor(words)]
  )
}

/** Of a proposal's earlier versions, the first with the search's words where
 * the proposal itself does not have them: why it is in the results. */
export function matchedAs(
  proposal: Pick<Proposal, "title" | "earlier" | "numbers">,
  text: string
) {
  const lists = lookedFor(wordsOf(text))
  if (lists.length === 0) return null
  const own = ({ title, numbers }: Pick<ProposalBills, "title" | "numbers">) =>
    hasEvery([title, ...numbers].join(" "), lists)
  if (own(proposal)) return null
  return proposal.earlier.find(own) ?? null
}

/** Whether any of a proposal's bills stands at a point. */
export const hasStanding = (
  { bills }: Pick<Proposal, "bills">,
  standing: Standing
) => bills.some(bill => standingOfBill(bill) === standing)

/** How many bills stand at each point: a proposal's bills are decided one by
 * one, so one proposal can count at two. */
export function countStandings(
  proposals: Pick<Proposal, "bills">[]
): Record<Standing, number> {
  const counts: Record<Standing, number> = {
    law: 0,
    passed: 0,
    advanced: 0,
    waiting: 0,
    petition: 0,
    aside: 0
  }
  for (const { bills } of proposals)
    for (const bill of bills) counts[standingOfBill(bill)]++
  return counts
}
