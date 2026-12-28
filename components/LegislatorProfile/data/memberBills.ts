import { MemberContent } from "components/db"

/** The bills the member filed as lead sponsor, and the ones they cosponsored
 * but didn't file. */
export function memberBillIds(
  member: Pick<MemberContent, "SponsoredBills" | "CoSponsoredBills">
) {
  const lead = member.SponsoredBills ?? []
  const leadSet = new Set(lead)
  const cosponsored = (member.CoSponsoredBills ?? []).filter(
    id => !leadSet.has(id)
  )
  return { lead, cosponsored }
}
