import {
  issueNow,
  MANY_SUBJECTS,
  ONE_PERSON,
  OTHER_PART,
  proposalPath
} from "../../functions/src/shared"

/**
 * The addresses of the issue pages.
 *
 *     /issues/194/housing                  an issue
 *     /issues/194/housing/5474             a part of it
 *     /issues/194/proposals/H1557          a proposal
 *     /issues/194/proposals/senior-tax-break   one that no bill is just about
 *     /issues/194/omnibus/economic-development  an omnibus proposal
 *
 * A part is a hearing in an issue that goes by its hearings, and a sub-issue
 * in one that goes by those (goesBySubIssues). Two more parts are named by
 * words: "other" for the bills that fit no sub-issue (OTHER_PART), and
 * "unsorted" for those nobody has looked at yet.
 *
 * A proposal has one address, which says nothing of where it is sorted: that
 * can change, and it can be in several sub-issues. The address has the first of
 * its bills by number, and any other of them leads there. So do the addresses
 * proposals had before, under an issue and one of its parts:
 *
 *     /issues/194/housing/5474/H1557
 */

/** A part of an issue: a number, or null for the bills not sorted yet. */
export type PartId = number | null

const OTHER = "other"
const UNSORTED = "unsorted"
const MANY = "many-subjects"
const PERSON = "one-person"

export const partSegment = (part: PartId) =>
  part === null
    ? UNSORTED
    : part === OTHER_PART
    ? OTHER
    : part === MANY_SUBJECTS
    ? MANY
    : part === ONE_PERSON
    ? PERSON
    : String(part)

/** The part an address names; undefined for one that names none. */
export const readPart = (segment: string): PartId | undefined =>
  segment === UNSORTED
    ? null
    : segment === OTHER
    ? OTHER_PART
    : segment === MANY
    ? MANY_SUBJECTS
    : segment === PERSON
    ? ONE_PERSON
    : /^[1-9]\d*$/.test(segment)
    ? Number(segment)
    : undefined

export const issueHref = (court: number, key: string) =>
  `/issues/${court}/${key}`

/** Where an address under an issue that was closed leads: the same page under
 * the issue that has its parts now, with whatever else the address carries.
 * Null for any other address. */
export function movedWithIssue(court: number, key: string, url: string) {
  const now = issueNow(key)
  return now && now !== key
    ? url.replace(issueHref(court, key), issueHref(court, now))
    : null
}

/** The page of the budget, bond and omnibus bills (MoneyBills.tsx). */
export const moneyHref = (court: number) => `/issues/${court}/budget-and-bonds`

export const partHref = (court: number, key: string, part: PartId) =>
  part === MANY_SUBJECTS
    ? moneyHref(court)
    : part === ONE_PERSON
    ? issueHref(court, key)
    : `${issueHref(court, key)}/${partSegment(part)}`

/** A hearing's page under an issue that goes by its hearings. */
export const hearingHref = (court: number, key: string, hearingId: number) =>
  partHref(court, key, hearingId)

/** A proposal's page, by any of its bills; or by its key, for one that was
 * first seen inside an omnibus proposal and has no bill of its own. */
export const proposalHref = proposalPath

/** An omnibus proposal's page, with the proposals in it (OmnibusPage.tsx). Its
 * name never changes. */
export const omnibusHref = (court: number, key: string) =>
  `/issues/${court}/omnibus/${key}`

/** The comparison of two of a proposal's bill texts. */
export const compareHref = (
  court: number,
  proposal: string,
  from: string,
  to: string
) => `${proposalHref(court, proposal)}/compare?from=${from}&to=${to}`
