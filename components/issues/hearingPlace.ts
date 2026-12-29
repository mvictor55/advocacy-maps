import { issuesHolding } from "../../functions/src/shared"
import { issueHref } from "./address"
import { issueSessions } from "./session"

/**
 * The issue a hearing sits under, for the hearing's own page (/hearing/…): by
 * its committee, or because the issue lists it (issuesHolding). The hearing
 * has no page under the issue, whose bills go by their subjects. A hearing no
 * issue holds, or one of a session the issue pages do not cover, has no
 * place.
 */
export const placeOfHearing = ({
  court,
  id,
  committeeCode
}: {
  /** Null where the hearing's record names no session. */
  court: number | null
  id: number
  committeeCode: string | null
}): { issueKey: string; issueHref: string } | null => {
  if (court === null || !issueSessions.includes(court)) return null
  if (!Number.isInteger(id)) return null
  const [issue] = issuesHolding({ id, committeeCode })
  return issue
    ? { issueKey: issue.key, issueHref: issueHref(court, issue.key) }
    : null
}
