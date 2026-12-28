import type { FeatureFlags } from "../featureFlags"
import { isIssue, ISSUES } from "../getStarted/issues"
import { issueHolds, issueOfCommittee, threadHref } from "./catalog"
import { lineageRefs } from "./threads"

/**
 * Where a bill's thread is, for the bill's own page.
 *
 * A thread belongs to a hearing (threads.ts), and a bill heard there has the
 * hearing's id on its record (or should: see placed). A later bill number
 * was never heard: its record says which bill it came from ("New draft of
 * S867"), so the bills it names are read, and the bills those name, until
 * one was heard. The thread's page is then under that hearing, by the heard
 * bill; the page redirects to the thread's own address if that bill is not
 * its first.
 *
 * A hearing sits under an issue by its committee, or because the issue
 * lists it (issueHolds). A hearing no issue holds has no thread page.
 */

/** As much of a bill as finding its thread takes. */
export type BillForThread = {
  id: string
  hearingIds?: string[]
  history?: { Action: string }[]
}

export type ThreadPointer = {
  href: string
  issueKey: string
  eventId: number
  /** The bill heard at the hearing: the asked bill, or the one it was
   * reached through. */
  heard: string
}

export type ThreadReaders = {
  /** A bill of the court; undefined where MAPLE has none. */
  bill: (id: string) => Promise<BillForThread | undefined>
  /** The code of the committee that held a hearing; null where the hearing
   * names none, undefined where MAPLE has no record of the hearing or it
   * was another session's (hostCommittee). */
  committeeOf: (eventId: number) => Promise<string | null | undefined>
  /** The hearings of the bill's session with a bill on their agenda, as the
   * hearings search lists them, earliest first. Asked only for a bill whose
   * record names hearings, none of them one of its session that MAPLE has
   * (placed). Left out, such a bill is placed nowhere. */
  heardAt?: (billId: string) => Promise<HeardAt[]>
}

/** A hearing with its committee's code; null where it names none. */
export type HeardAt = { eventId: number; committeeCode: string | null }

/** What a hearing's record says of who held it. */
export type HearingHost = {
  CommitteeCode?: string | null
  GeneralCourtNumber?: number | null
}

/**
 * What `committeeOf` answers for a hearing with this host, asked for a bill
 * of `court`: the committee's code, null where the record names none, and
 * undefined where the hearing was another session's. Bill numbers are reused
 * every session, and a bill's record can name the hearing of an earlier
 * session's bill of its number. This session has no page under that hearing
 * (readAgenda), so the bill is not placed there. A few hearings have no
 * session on record, and are taken as the bill's own.
 */
export function hostCommittee(
  court: number,
  host: HearingHost | undefined
): string | null | undefined {
  const session = host?.GeneralCourtNumber
  if (session && session !== court) return undefined
  return host?.CommitteeCode ?? null
}

/** How many bills back a later number is followed, and how many are read at
 * each step. An omnibus names dozens of bills; the first few find a hearing
 * as well as all of them would. */
const STEPS = 4
const PER_STEP = 6

const eventIdOf = (hearingId: string) => {
  const found = /^hearing-(\d+)$/.exec(hearingId)
  return found ? Number(found[1]) : null
}

/** A bill's thread under a hearing; null where no issue holds the hearing. */
function under(
  court: number,
  billId: string,
  { eventId, committeeCode }: HeardAt
): ThreadPointer | null {
  const issue = ISSUES.find(i => issueHolds(i, { id: eventId, committeeCode }))
  if (!issue) return null
  return {
    href: threadHref(court, issue.key, eventId, billId),
    issueKey: issue.key,
    eventId,
    heard: billId
  }
}

/**
 * The thread of a bill that was itself heard, by the hearings on its record.
 *
 * Where the record names hearings and none is one of the bill's session
 * that MAPLE has, the record is wrong: it can carry the hearing of an
 * earlier session's bill of the same number in place of the bill's own.
 * The hearings search, which the issue pages are listed from, is then asked
 * which hearings of the session had the bill on their agenda.
 */
async function placed(
  court: number,
  bill: BillForThread,
  readers: ThreadReaders
): Promise<ThreadPointer | null> {
  const named = bill.hearingIds ?? []
  let own = false
  for (const hearingId of named) {
    const eventId = eventIdOf(hearingId)
    if (eventId === null) continue
    const committeeCode = await readers.committeeOf(eventId)
    if (committeeCode === undefined) continue
    own = true
    const found = under(court, bill.id, { eventId, committeeCode })
    if (found) return found
  }
  if (named.length === 0 || own || !readers.heardAt) return null
  for (const hearing of await readers.heardAt(bill.id)) {
    const found = under(court, bill.id, hearing)
    if (found) return found
  }
  return null
}

/** The thread a bill is part of, or null where none of the bills it leads
 * back to was heard at a hearing an issue holds. */
export async function threadOfBill(
  court: number,
  bill: BillForThread,
  readers: ThreadReaders
): Promise<ThreadPointer | null> {
  const seen = new Set([bill.id])
  let frontier = [bill]
  for (let step = 0; step <= STEPS && frontier.length > 0; step++) {
    for (const candidate of frontier) {
      const found = await placed(court, candidate, readers)
      if (found) return found
    }
    const next = frontier
      .flatMap(b => (b.history ?? []).flatMap(h => lineageRefs(h.Action)))
      .filter(id => !seen.has(id) && (seen.add(id), true))
      .slice(0, PER_STEP)
    frontier = (await Promise.all(next.map(id => readers.bill(id)))).flatMap(
      b => b ?? []
    )
  }
  return null
}

/** The issue a bill's page names: its thread's, or else that of the
 * committee that has the bill now; null where it has neither. */
export const issueOfBill = (
  bill: { currentCommittee?: { id?: string } },
  thread: ThreadPointer | null
) => {
  const issue = thread?.issueKey ?? issueOfCommittee(bill.currentCommittee?.id)
  return isIssue(issue) ? issue : null
}

/**
 * Whether a bill's page shows the bill's older topic tags. Where the issues
 * stand in for the tags (the issuesEverywhere flag), a bill whose page names
 * its issue leaves them out. A bill with no issue has nothing in their
 * place, and keeps them: shown once its thread has been read (`read`) and
 * has given no issue either, so they never show and then go.
 */
export const keepsTopicTags = (
  {
    issuePages,
    issuesEverywhere
  }: Pick<FeatureFlags, "issuePages" | "issuesEverywhere">,
  bill: { currentCommittee?: { id?: string } },
  thread: ThreadPointer | null,
  read: boolean
) => !(issuePages && issuesEverywhere) || (read && !issueOfBill(bill, thread))
