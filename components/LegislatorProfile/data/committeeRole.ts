/**
 * A legislator's role on a committee, read from the committee's record. Kept
 * apart from the code that reads the database so any component can use it.
 */
export type CommitteeRole = "houseChair" | "senateChair" | "member"

export type MemberCommittee = {
  code: string
  name: string
  role: CommitteeRole
}

export type CommitteeDoc = {
  content?: {
    FullName?: string
    HouseChairperson?: { MemberCode?: string } | null
    SenateChairperson?: { MemberCode?: string } | null
  }
}

export function committeeRole(
  doc: CommitteeDoc | undefined,
  memberCode: string
): CommitteeRole {
  if (doc?.content?.HouseChairperson?.MemberCode === memberCode)
    return "houseChair"
  if (doc?.content?.SenateChairperson?.MemberCode === memberCode)
    return "senateChair"
  return "member"
}
