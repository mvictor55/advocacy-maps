import { DateTime } from "luxon"
import {
  BillForThread,
  generalCourts,
  goesBySubIssues,
  HeardAt,
  HearingHost,
  homeOfBill,
  hostCommittee,
  IssueKey,
  issueOfBill,
  IssuePlace,
  placeUnder,
  ThreadReaders,
  threadsOfBill,
  throughRecord
} from "../shared"

/**
 * The places of every bill of a session among the issues
 * (shared/issuePlaces.ts), worked out from the session's bills and MAPLE's
 * hearings, with no database in it (updateBillIssues.ts reads and writes).
 *
 * The rules are those of a bill's own page: the issue it was sorted into, or
 * that of a hearing that heard the bill, or that heard the bill its record
 * leads back to, and otherwise of the committee that has it
 * (shared/threadOfBill.ts). A part of an issue is
 * such a hearing or, where the issue goes by sub-issues in the session, one
 * of those, by the rule its followers' bills are placed by
 * (shared/subIssues.ts).
 *
 * A bill's page names one issue. The bill also has a place under each other
 * hearing that heard it and each other issue that lists the hearing, since
 * those pages list the bill too. The page's own comes first.
 */

export type SessionBill = BillForThread & {
  title: string
  currentCommittee?: { id?: string }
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
      await homeOfBill(court, bill)
    )
    places.set(
      bill.id,
      own.length > 0 || !issue ? own : [{ issue, part: null }]
    )
  }
  return underSubIssues(court, byId, hearings, places)
}

/** The same places with sub-issues for their parts, in the issues that go by
 * them in the session. */
async function underSubIssues(
  court: number,
  bills: Map<string, SessionBill>,
  hearings: SessionHearing[],
  places: Map<string, IssuePlace[]>
) {
  const heard = new Map(hearings.map(h => [h.eventId, h.bills]))
  const heardAt = async (ids: number[]) =>
    new Map(ids.map(id => [id, heard.get(id) ?? []]))
  const byIssue = new Map<IssueKey, SessionBill[]>()
  for (const [id, own] of places)
    for (const issue of new Set(own.map(place => place.issue)))
      if (goesBySubIssues(court, issue))
        byIssue.set(issue, [...(byIssue.get(issue) ?? []), bills.get(id)!])
  const placed = new Map<IssueKey, Map<string, number>>()
  for (const [issue, own] of byIssue)
    placed.set(issue, await placeUnder(court, issue, own, heardAt))
  const found = new Map<string, IssuePlace[]>()
  for (const [id, listed] of places) {
    const own: IssuePlace[] = []
    for (const place of listed) {
      const parts = placed.get(place.issue)
      if (!parts) own.push(place)
      // Heard at two hearings of the issue, it is still in one part.
      else if (!own.some(other => other.issue === place.issue))
        own.push({
          issue: place.issue,
          // A new draft can have a title of its own. It goes where the bill it
          // came from does, as the issue's page keeps a proposal together.
          part: await throughRecord(
            bills.get(id)!,
            async ref => bills.get(ref),
            async bill => parts.get(bill.id) ?? null
          )
        })
    }
    found.set(id, own)
  }
  return found
}
