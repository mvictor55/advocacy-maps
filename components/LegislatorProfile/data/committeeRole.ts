/**
 * A legislator's role on a committee, read from the committee's record. Kept
 * apart from the code that reads the database so any component can use it.
 */
export type CommitteeRole = "houseChair" | "senateChair" | "member"

export type MemberCommittee = {
  code: string
  name: string
  role: CommitteeRole
  /** Whether its record lists any bills, before it or reported out. */
  hasBills: boolean
}

export type CommitteeDoc = {
  content?: {
    FullName?: string
    HouseChairperson?: { MemberCode?: string } | null
    SenateChairperson?: { MemberCode?: string } | null
    DocumentsBeforeCommittee?: string[]
    ReportedOutDocuments?: string[]
  }
}

/** Whether a committee's record lists any bills. */
export const committeeHasBills = (doc: CommitteeDoc | undefined) =>
  Boolean(
    doc?.content?.DocumentsBeforeCommittee?.length ||
      doc?.content?.ReportedOutDocuments?.length
  )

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
