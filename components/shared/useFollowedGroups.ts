import { useEffect, useState } from "react"
import {
  billsThrough,
  groupName,
  GroupRecord,
  groupThrough
} from "../../functions/src/shared"
import { useAuth } from "../auth"
import { watchGroups } from "./FollowingQueries"

export { billsThrough }

/** The proposals, hearings and sub-issues the reader follows, each with the
 * bills it holds; none until they are read, or for a reader who isn't signed
 * in. */
export function useFollowedGroups(enabled = true): GroupRecord[] {
  const uid = useAuth().user?.uid
  const [groups, setGroups] = useState<GroupRecord[]>([])
  useEffect(() => {
    if (!uid || !enabled) {
      setGroups([])
      return
    }
    return watchGroups(uid, setGroups)
  }, [uid, enabled])
  return groups
}

/** What a bill is followed through, by the name a reader knows it by. Null
 * for a bill followed on its own. */
export function followedThrough(
  groups: GroupRecord[],
  court: number,
  billId: string
) {
  const group = groupThrough(groups, court, billId)
  return group && groupName(group)
}
