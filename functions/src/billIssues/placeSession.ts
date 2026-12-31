import { DateTime } from "luxon"
import {
  addProposals,
  BillForThread,
  generalCourts,
  goesBySubIssues,
  HeardAt,
  HearingHost,
  homesOfBill,
  hostCommittee,
  issueOfBill,
  IssuePlace,
  placesInProposal,
  placesOfAll,
  readPicks,
  readVersions,
  ThreadBill,
  ThreadReaders,
  threadsOfBill,
  throughRecord
} from "../shared"

/**
 * The places of every bill of a session among the issues
 * (shared/issuePlaces.ts), worked out from the session's bills and MAPLE's
 * hearings, with no database in it (updateBillIssues.ts reads and writes).
 *
 * The rules are those of a bill's own page: the issue of each of its
 * sub-issues, and that of a hearing that heard the bill, or that heard the bill
 * its record leads back to, and otherwise of the committee that has it
 * (shared/threadOfBill.ts). A part of an issue is such a hearing or, where the
 * issue goes by sub-issues in the session, one of those, by the rule its
 * followers' bills are placed by (shared/proposalPlaces.ts).
 *
 * The bill also has a place under each other hearing that heard it and each
 * other issue that lists the hearing, since those pages list the bill too.
 */

export type SessionBill = BillForThread & {
  title: string
  currentCommittee?: { id?: string }
  /** The bills with the same text, where the daily job stored them
   * (functions/src/proposals). */
  proposal?: readonly string[] | null
}

/** A hearing of any session, with the bills on its agenda. */
export type SessionHearing = {
  eventId: number
  /** In milliseconds. */
  startsAt: number
  host?: HearingHost
  bills: { id: string; title: string }[]
}

/** Whether a hearing was one of a session's: by its day, as the hearings
 * search sorts them (hearings/search.ts). */
const heldIn = (court: number, { startsAt, host }: SessionHearing) => {
  const years = generalCourts[court]
  if (!years) return host?.GeneralCourtNumber === court
  const { year } = DateTime.fromMillis(startsAt, { zone: "America/New_York" })
  return year >= years.FirstYear && year <= years.SecondYear
}

/** Finds bills and hearings among those at hand, as a bill's page asks the
 * database and the hearings search for them. */
function readersOf(
  court: number,
  bills: Map<string, SessionBill>,
  hearings: SessionHearing[]
) {
  const byId = new Map(hearings.map(h => [h.eventId, h]))
  const heardAt = new Map<string, HeardAt[]>()
  for (const { eventId, host, bills } of hearings
    .filter(h => heldIn(court, h))
    .sort((a, b) => a.startsAt - b.startsAt))
    for (const id of new Set(bills.map(b => b.id)))
      heardAt.set(id, [
        ...(heardAt.get(id) ?? []),
        { eventId, committeeCode: host?.CommitteeCode ?? null }
      ])
  return {
    bill: async (id: string) => bills.get(id),
    committeeOf: async (eventId: number) => {
      const hearing = byId.get(eventId)
      return hearing && hostCommittee(court, hearing.host)
    },
    heardAt: async (id: string) => heardAt.get(id) ?? []
  } satisfies ThreadReaders
}

/** The places of each of the session's bills by bill id; none for a bill
 * under no issue. */
export async function placeSession(
  court: number,
  bills: SessionBill[],
  hearings: SessionHearing[]
): Promise<Map<string, IssuePlace[]>> {
  const byId = new Map(bills.map(bill => [bill.id, bill]))
  const readers = readersOf(court, byId, hearings)
  const places = new Map<string, IssuePlace[]>()
  for (const bill of bills) {
    const threads = await threadsOfBill(court, bill, readers)
    const own = threads.map(({ issueKey, eventId, sorted }) => ({
      issue: issueKey,
      // The hearing is no part of an issue that only has the bill.
      part: sorted ? null : eventId
    }))
    const issue = issueOfBill(
      bill,
      threads[0] ?? null,
      await homesOfBill(court, bill)
    )
    places.set(
      bill.id,
      own.length > 0 || !issue ? own : [{ issue, part: null }]
    )
  }
  return goesBySubIssues(court) ? underSubIssues(court, byId, places) : places
}

/** The same places with sub-issues for their parts: each sub-issue of the
 * bill's proposal, and then each other issue that has the bill. */
async function underSubIssues(
  court: number,
  bills: Map<string, SessionBill>,
  places: Map<string, IssuePlace[]>
) {
  const read = new Map(
    [...bills].map(([id, bill]): [string, ThreadBill] => [
      id,
      {
        id,
        title: bill.title,
        actions: (bill.history ?? []).map(line => line.Action),
        proposal: bill.proposal ?? null,
        picked: readPicks(bill.subIssues)
      }
    ])
  )
  await addProposals(court, read.values())
  const versions = readVersions(read)
  const found = new Map<string, IssuePlace[]>()
  for (const [id, listed] of places) {
    const own = await placesInProposal(court, versions, id, id => read.get(id))
    // An amendment printed under a number of its own goes where the bill it
    // names does.
    const sorted =
      own.length > 0
        ? own
        : (await throughRecord(
            bills.get(id)!,
            async ref => bills.get(ref),
            async bill => {
              const those = await placesOfAll(court, [
                { ...bill, picked: readPicks(bill.subIssues) }
              ])
              return those.length > 0 ? those : null
            }
          )) ?? []
    const issues = new Set(listed.map(({ issue }) => issue))
    found.set(id, [
      ...sorted.map(({ issue, part }) => ({ issue, part })),
      ...[...issues]
        .filter(issue => !sorted.some(place => place.issue === issue))
        .map(issue => ({ issue, part: null }))
    ])
  }
  return found
}
