import { goesBySubIssues, issuesHolding } from "../../functions/src/shared"
import { hearingHref, issueHref } from "./address"
import { issueSessions } from "./session"

/**
 * Where a hearing sits among the issue pages, for the hearing's own page on
 * the main site (/hearing/…).
 *
 * A hearing sits under an issue by its committee, or because the issue lists
 * it (issuesHolding): the first issue that holds it, as a bill's page finds
 * its own (threadOfBill.ts). Its page there lists the bills it heard as
 * proposals. In an issue that goes by sub-issues a hearing has no page of its
 * own but this one. A hearing no issue holds, or one of a session the issue
 * pages do not cover, has no place.
 */
export type HearingPlace = {
  issueKey: string
  /** The issue's page. */
  issueHref: string
  /** The hearing's own page under the issue; null where it has none. */
  hearingHref: string | null
}

export const placeOfHearing = ({
  court,
  id,
  committeeCode
}: {
  /** Null where the hearing's record names no session. */
  court: number | null
  id: number
  committeeCode: string | null
}): HearingPlace | null => {
  if (court === null || !issueSessions.includes(court)) return null
  if (!Number.isInteger(id)) return null
  const [issue] = issuesHolding(court, { id, committeeCode })
  return issue
    ? {
        issueKey: issue.key,
        issueHref: issueHref(court, issue.key),
        hearingHref: goesBySubIssues(court, issue.key)
          ? null
          : hearingHref(court, issue.key, id)
      }
    : null
}
