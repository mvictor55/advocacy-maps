import { loadDoc } from "../db/common"
import { hearingLabel } from "../getStarted/hearings"
import { isIssue, issueOf } from "../getStarted/issues"
import { CatalogHearing, issueHolds, listIssueMenu } from "./catalog"
import { agendaBills } from "./grouping"
import { readWithLater } from "./histories"
import { findIssue } from "./issues"
import { HearingDoc, transcriptsOf } from "./load"
import { everyNumber, listProposals, Proposal } from "./proposals"
import { listTestimony, rollUp, TestimonyView } from "./testimony"
import type { IssueHearing } from "./types"

/** The testimony on a proposal and the versions before it. */
export type Voices = { id: string; title: string; testimony: TestimonyView[] }

export type HearingPageProps = {
  issue: {
    id: string
    court: number
    /** The name as written, for an issue written by hand (issues.ts); null
     * for an issue of the catalog, whose name is a translation. */
    name: string | null
  }
  hearing: IssueHearing
  /** The committee's name for what the hearing covered, tidied as the
   * catalog lists it; null where it gave none. */
  name: string | null
  /** The issue's hearings, for the menu beside the list; empty for an issue
   * written by hand, or where they could not be read. */
  menu: CatalogHearing[]
  /** What the hearing heard, as an issue's page lists it (proposals.ts). */
  proposals: Proposal[]
  /** The proposals with testimony on MAPLE, and that testimony. */
  voices: Voices[]
  billCount: number
  /** Whether the hearing has been held. */
  held: boolean
  /** False where the testimony search could not be reached, so none is
   * listed though the bills may have some. */
  testimonyListed: boolean
}

/** Whether an issue has a hearing among its sub-issues: written there by
 * hand, or held by one of a catalog issue's committees. */
export function issueOfHearing(
  court: number,
  id: string,
  eventId: number,
  committeeCode: string | null
): HearingPageProps["issue"] | null {
  const written = findIssue(court, id)
  if (written)
    return written.subIssues.some(
      s => "hearingId" in s && s.hearingId === `hearing-${eventId}`
    )
      ? { id, court, name: written.name }
      : null
  return isIssue(id) && issueHolds(issueOf(id), { id: eventId, committeeCode })
    ? { id, court, name: null }
    : null
}

/**
 * Everything a hearing's page renders, resolved server-side: the hearing and
 * the proposals its agenda's bills are of, each at its newest version. Null
 * where MAPLE has no record of the hearing, it was another session's or the
 * issue doesn't have it.
 */
export async function loadHearingPage(
  court: number,
  issueId: string,
  eventId: number
): Promise<HearingPageProps | null> {
  const id = `hearing-${eventId}`
  const [doc, menu] = await Promise.all([
    loadDoc(`events/${id}`) as Promise<HearingDoc | undefined>,
    findIssue(court, issueId) ? [] : listIssueMenu(court, issueId)
  ])
  if (!doc) return null
  const { content } = doc
  // A few hearings have no session on record; any other has its pages under
  // its own.
  const session = content?.HearingHost?.GeneralCourtNumber
  if (session && session !== court) return null
  const committeeCode = content?.HearingHost?.CommitteeCode ?? null
  const issue = issueOfHearing(court, issueId, eventId, committeeCode)
  if (!issue) return null

  const billIds = agendaBills(content?.HearingAgendas).map(({ id }) => id)
  const startsAt = doc.startsAt?.toMillis() ?? 0
  const bills = await readWithLater(court, billIds)
  const proposals = listProposals([{ id: eventId, startsAt, billIds }], bills)

  // Testimony is read only for the bills that have some.
  const filed = await listTestimony(
    court,
    proposals
      .flatMap(everyNumber)
      .filter(id => (bills.get(id)?.testimony ?? 0) > 0)
  ).catch(() => null)
  const voices = proposals.flatMap((proposal): Voices[] => {
    const numbers = everyNumber(proposal)
    const testimony = rollUp(
      (filed ?? []).filter(({ billId }) => numbers.includes(billId))
    )
    return testimony.length > 0
      ? [{ id: proposal.id, title: proposal.title, testimony }]
      : []
  })
  return {
    issue,
    hearing: {
      id,
      eventId,
      startsAt,
      committeeName: content?.Name ?? null,
      transcripts: transcriptsOf(doc)
    },
    name:
      hearingLabel(
        (content?.HearingAgendas ?? []).map(({ Topic }) => Topic ?? ""),
        content?.Description ?? undefined
      ) || null,
    menu,
    proposals,
    voices,
    billCount: billIds.length,
    held: startsAt > 0 && startsAt < Date.now(),
    testimonyListed: filed !== null
  }
}
