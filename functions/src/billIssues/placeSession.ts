import { DateTime } from "luxon"
import {
  BillForThread,
  generalCourts,
  HeardAt,
  HearingHost,
  hostCommittee,
  IssueKey,
  issueOfBill,
  IssuePlace,
  placeBills,
  SUB_ISSUES,
  ThreadReaders,
  threadsOfBill,
  throughRecord,
  usesSubIssues
} from "../shared"

/**
 * The places of every bill of a session among the issues
 * (shared/issuePlaces.ts), worked out from the session's bills and MAPLE's
 * hearings, with no database in it (updateBillIssues.ts reads and writes).
 *
 * The rules are those of a bill's own page: the issue of a hearing that heard
 * the bill, or that heard the bill its record leads back to, and otherwise of
 * the committee that has it (shared/threadOfBill.ts). A part of an issue is
 * such a hearing up to the 194th session, and from the 195th on an entry of
 * the standing list, by the rule its followers' bills are placed by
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
    const own = threads.map(({ issueKey, eventId }) => ({
      issue: issueKey,
      part: eventId
    }))
    const issue = issueOfBill(bill, threads[0] ?? null)
    places.set(
      bill.id,
      own.length > 0 || !issue ? own : [{ issue, part: null }]
    )
  }
  return usesSubIssues(court)
    ? underSubIssues(court, byId, hearings, places)
    : places
}

/** The same places with sub-issues of the standing list for their parts, in
 * a session that goes by it. */
async function underSubIssues(
  court: number,
  bills: Map<string, SessionBill>,
  hearings: SessionHearing[],
  places: Map<string, IssuePlace[]>
) {
  const heard = new Map(hearings.map(h => [h.eventId, h.bills]))
  const byIssue = new Map<IssueKey, SessionBill[]>()
  const issuesOf = new Map(
    [...places].map(([id, own]) => [id, [...new Set(own.map(p => p.issue))]])
  )
  for (const [id, issues] of issuesOf)
    for (const issue of issues)
      byIssue.set(issue, [...(byIssue.get(issue) ?? []), bills.get(id)!])
  const placed = new Map(
    [...byIssue].map(([issue, own]) => [
      issue,
      placeBills(
        court,
        own,
        heard,
        SUB_ISSUES.filter(s => s.issue === issue)
      )
    ])
  )
  const found = new Map<string, IssuePlace[]>()
  for (const [id, issues] of issuesOf) {
    const own: IssuePlace[] = []
    for (const issue of issues)
      own.push({
        issue,
        // A new draft can have a title of its own. It goes where the bill it
        // came from does, as the issue's page keeps a proposal together.
        part: await throughRecord(
          bills.get(id)!,
          async ref => bills.get(ref),
          async bill => placed.get(issue)?.get(bill.id) ?? null
        )
      })
    found.set(id, own)
  }
  return found
}
