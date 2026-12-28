import { useMemo } from "react"
import type { ProfileRecord } from "./ProfileRecord"
import {
  useCommitteeHearings,
  useCommittees,
  useMemberVotes
} from "./useProfileData"

/** Reads the record for a legislator's page. `committeeCodes` must keep
 * its identity between renders (memoize it). */
export function useLoadProfileRecord(
  court: number,
  memberCode: string,
  committeeCodes: string[]
): ProfileRecord {
  const committees = useCommittees(court, memberCode, committeeCodes)
  const hearings = useCommitteeHearings(memberCode, committeeCodes)
  const votes = useMemberVotes(court, memberCode)
  return useMemo(
    () => ({ committees, hearings, votes }),
    // The hooks return a new object each render; their contents say whether
    // anything changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify([committees, hearings]), votes.status]
  )
}
