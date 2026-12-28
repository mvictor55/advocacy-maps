import { ISSUES } from "../getStarted/issues"
import { hearingHref, issueHolds, issueHref } from "./catalog"
import { issueSessions } from "./session"

/**
 * Where a hearing sits among the issue pages, for the hearing's own page on
 * the main site (/hearing/…).
 *
 * A hearing sits under an issue by its committee, or because the issue lists
 * it (issueHolds): the first issue that holds it, as a bill's page finds its
 * own (threadOfBill.ts). Its page there lists the bills it heard as
 * proposals. A hearing no issue holds, or one of a session the issue pages
 * do not cover, has no place.
 */
export type HearingPlace = {
  issueKey: string
  /** The issue's page. */
  issueHref: string
  /** The hearing's own page under the issue. */
  hearingHref: string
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
  const issue = ISSUES.find(i => issueHolds(i, { id, committeeCode }))
  return issue
    ? {
        issueKey: issue.key,
        issueHref: issueHref(court, issue.key),
        hearingHref: hearingHref(court, issue.key, id)
      }
    : null
}
