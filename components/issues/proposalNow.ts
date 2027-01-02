import { byNumber, placesOfBill, ToPlace } from "../../functions/src/shared"
import type { ThreadRef } from "../shared/FollowingQueries"
import type { BillFate } from "./fates"
import { readWithLater } from "./histories"
import type { OfferedSubIssue } from "./OfferSubIssues"
import { billFate, proposalBills, versionsOf } from "./proposals"

/**
 * The proposal a bill is of, and where it is now, for pages that have the
 * bill and not the proposal: the bill's own page, a reader's list of what they
 * follow, and the last step of testifying.
 */
export type ProposalNow = {
  court: number
  /** The first of the proposal's bills by number, which its address names. */
  id: string
  title: string
  /** The proposal's own bills, by number. */
  own: string[]
  /** Those and the bills they went into, which its followers follow
   * (followedWith in versions.ts). */
  numbers: string[]
  /** Where each of its own bills stands. */
  bills: BillFate[]
  /** The bill to go by now for the one asked about (goesOnAs in versions.ts):
   * itself, one it went into, or one with the same text that is further
   * along. */
  now: BillFate
  /** The day of the latest action on that bill, as the Legislature records it;
   * "" where none is dated. */
  last: string
  /** Whether that is another bill than the one asked about. */
  moved: boolean
  /** Whether it is one with the same text, which the bill asked about did not
   * go into. */
  sameText: boolean
  /** What says which sub-issues it is associated with (subIssuesNow). */
  toPlace: (ToPlace & { id: string })[]
}

/** The sub-issues a proposal is associated with, one time each. They are read
 * only when they are needed: a session's list of them is long. */
export const subIssuesNow = async ({
  court,
  toPlace
}: Pick<ProposalNow, "court" | "toPlace">): Promise<OfferedSubIssue[]> => {
  const places = (
    await Promise.all(toPlace.map(bill => placesOfBill(court, bill)))
  ).flat()
  return Array.from(
    new Map(
      places.map(({ issue, part }) => [part, { issue, id: part }])
    ).values()
  )
}

/** Null where MAPLE has no copy of the bill. */
export async function readProposalNow(
  court: number,
  asked: string
): Promise<ProposalNow | null> {
  const bills = await readWithLater(court, [asked])
  if (!bills.has(asked)) return null
  const versions = versionsOf(bills, [])
  const { id, title, numbers } = proposalBills(
    versions,
    bills,
    versions.leadOf(asked)
  )
  const own = numbers.filter(id => bills.has(id)).sort(byNumber)
  const fate = (id: string) => billFate(versions, bills, id)

  const now = fate(versions.goesOnAs(asked))
  return {
    court,
    id,
    title,
    own,
    numbers: versions.followedWith(asked),
    bills: own.map(fate),
    now,
    last: bills.get(now.id)?.lastDate ?? "",
    moved: now.id !== asked,
    sameText:
      now.id !== asked &&
      own.includes(now.id) &&
      !versions.billsAfter([asked]).includes(now.id),
    toPlace: numbers.flatMap(id => {
      const bill = bills.get(id)
      return bill ? [{ id, title: bill.title, picked: bill.picked }] : []
    })
  }
}

/** The proposal as following it needs it. */
export const threadRefOf = ({
  court,
  id,
  title,
  own,
  numbers
}: ProposalNow): ThreadRef => ({
  court,
  billId: id,
  title,
  own,
  billIds: numbers
})
