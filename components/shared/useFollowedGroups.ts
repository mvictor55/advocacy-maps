import { useEffect, useState } from "react"
import { useAuth } from "../auth"
import { billTopicName, GroupRecord, watchGroups } from "./FollowingQueries"

/** The proposals and sub-issues the reader follows, each with the bills it
 * holds; none until they are read, or for a reader who isn't signed in. */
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

const courtOf = (group: GroupRecord) =>
  (group.hearingLookup ?? group.threadLookup)?.court ?? 0

/** The bills followed only because something holding them is, by topic. */
export const billsThrough = (groups: GroupRecord[]) =>
  new Set(
    groups.flatMap(group =>
      group.added.map(id => billTopicName(courtOf(group), id))
    )
  )

/** What a bill is followed through, by the name a reader knows it by: the
 * proposal where there is one, since it says more than its hearing. Null for
 * a bill followed on its own. */
export function followedThrough(
  groups: GroupRecord[],
  court: number,
  billId: string
) {
  const topic = billTopicName(court, billId)
  if (!billsThrough(groups).has(topic)) return null
  const holding = groups.filter(
    group => courtOf(group) === court && group.billIds.includes(billId)
  )
  const thread = holding.find(group => group.threadLookup)?.threadLookup
  if (thread) return thread.title
  return holding.find(group => group.hearingLookup)?.hearingLookup?.name ?? null
}
