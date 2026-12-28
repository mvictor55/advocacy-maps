import { OTHER_PART } from "../../functions/src/shared"
import type { IssueKey } from "../getStarted/issues"
import { maple } from "../links"
import type { Proposal } from "./proposals"

/**
 * The addresses of the issue pages.
 *
 *     /issues/194/housing                  an issue
 *     /issues/194/housing/5474             a part of it
 *     /issues/194/housing/5474/H1557       a proposal in that part
 *
 * A part is a hearing in an issue that goes by its hearings, and a sub-issue
 * in one that goes by those (goesBySubIssues). Two more parts are named by
 * words: "other" for the bills that fit no sub-issue (OTHER_PART), and
 * "unsorted" for those nobody has looked at yet.
 *
 * A proposal has one address, under the part it is in. Any other that names
 * one of its bills leads there: one from before it was sorted, by its
 * hearing, or from before it was moved (loadThread.ts).
 */

/** A part of an issue: a number, or null for the bills not sorted yet. */
export type PartId = number | null

const OTHER = "other"
const UNSORTED = "unsorted"

export const partSegment = (part: PartId) =>
  part === null ? UNSORTED : part === OTHER_PART ? OTHER : String(part)

/** The part an address names; undefined for one that names none. */
export const readPart = (segment: string): PartId | undefined =>
  segment === UNSORTED
    ? null
    : segment === OTHER
    ? OTHER_PART
    : /^[1-9]\d*$/.test(segment)
    ? Number(segment)
    : undefined

export const issueHref = (court: number, key: string) =>
  `/issues/${court}/${key}`

export const partHref = (court: number, key: string, part: PartId) =>
  `${issueHref(court, key)}/${partSegment(part)}`

/** A hearing's page under an issue that goes by its hearings. */
export const hearingHref = (court: number, key: string, hearingId: number) =>
  partHref(court, key, hearingId)

/** A proposal's page: under its part, by the first of its bills heard. */
export const threadHref = (
  court: number,
  key: string,
  part: PartId,
  billId: string
) => `${partHref(court, key, part)}/${billId}`

/** Where a listed proposal opens: its page or, until a committee has heard
 * it, the page of the bill that carries it. */
export const proposalHref = (
  court: number,
  key: string,
  proposal: Pick<Proposal, "id" | "hearingId" | "billId" | "under">
) => {
  if (proposal.hearingId === null)
    return maple.bill({ court, id: proposal.billId })
  const { issue, part } = proposal.under ?? {
    issue: key as IssueKey,
    part: proposal.hearingId
  }
  return threadHref(court, issue, part, proposal.id)
}

/** The comparison of two of a proposal's bill texts. */
export const compareHref = (
  court: number,
  key: string,
  part: PartId,
  thread: string,
  from: string,
  to: string
) => `${threadHref(court, key, part, thread)}/compare?from=${from}&to=${to}`
