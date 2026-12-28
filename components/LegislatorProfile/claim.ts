import { collection, getDocs, limit, query, where } from "firebase/firestore"
import { useAsync } from "react-async-hook"

import { Profile } from "components/db/profile/types"
import { firestore } from "components/firebase"

/**
 * The MAPLE account that manages a legislator's page. A page is claimed only
 * by an account with the `legislator` role, which the server gives once the
 * office has confirmed the request (docs/legislator-signup.md). Any other
 * account that names the member, such as one still waiting for an answer,
 * does not count.
 */
export type LegislatorClaim = { uid: string; profile: Profile }

export async function loadLegislatorClaim(
  memberCode: string
): Promise<LegislatorClaim | null> {
  const snap = await getDocs(
    query(
      collection(firestore, "profiles"),
      where("memberId", "==", memberCode),
      where("role", "==", "legislator"),
      where("public", "==", true),
      limit(1)
    )
  )
  const doc = snap.docs[0]
  if (!doc) return null
  const profile = doc.data() as Profile
  // The query already asks for the role. Checked again here so that a change
  // to the query can't quietly let another kind of account claim a page.
  if (profile.role !== "legislator" || profile.memberId !== memberCode)
    return null
  return { uid: doc.id, profile }
}

/**
 * `undefined` while loading, `null` for an unclaimed page. A read that fails
 * shows the page as unclaimed rather than not at all.
 */
export function useLegislatorClaim(
  memberCode: string
): LegislatorClaim | null | undefined {
  const { result, loading, error } = useAsync(loadLegislatorClaim, [memberCode])
  if (loading) return undefined
  if (error) return null
  return result ?? null
}
