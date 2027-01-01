/** Who a bill lists as its sponsor, as the Legislature sends it. `Type` is 1
 * for a legislator, 2 for a committee, and 3 and 4 for a request from outside
 * the Legislature. */
export type ListedSponsor = {
  Id?: string | null
  Name?: string | null
  Type?: number | null
}

const COMMITTEE = 2

/**
 * A bill's sponsor, or undefined where it has none.
 *
 * A conference committee's report lists the committee there, named after what
 * it met on: H.5511's is "Teacher Preparation and Student Literacy". That is
 * not who filed it, so it is left out. Every other committee has a code
 * ("J14"); these have none, on all 60 reports of the 192nd to 194th courts
 * and on no other bill.
 *
 * mcp-server/queries.ts has its own copy (`sponsorName`), as its image holds
 * no other file of the site's. A test in chat-agent holds the two equal.
 */
export const sponsorOf = <S extends ListedSponsor>(
  content: { PrimarySponsor?: S | null } | null | undefined
): S | undefined => {
  const sponsor = content?.PrimarySponsor
  return sponsor && !(sponsor.Type === COMMITTEE && !sponsor.Id)
    ? sponsor
    : undefined
}
