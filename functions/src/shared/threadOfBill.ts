import { issueOfCommittee, issuesHolding, IssueKey } from "./issues"
import { lineageRefs } from "./lineage"
import { readPicks } from "./picks"
import { homesOf } from "./subIssues"

/**
 * The issue a bill is in, by the hearing it was at, for the bill's own page.
 *
 * A bill that was heard has the hearing's id on its record (or should: see
 * placed). A later bill number was never heard: its record says which bill it
 * came from ("New draft of S867"), so the bills it names are read, and the
 * bills those name, until one was heard.
 *
 * A bill someone sorted belongs to the issue of each of its sub-issues,
 * whichever committee heard it (homesOf in subIssues.ts), and to the issue the
 * hearing is under, by its committee or because the issue lists it
 * (issueHolds).
 *
 * Its proposal's page is no part of this: that goes by the bill alone
 * (proposalPath in followedGroups.ts).
 */

/** As much of a bill as finding its thread takes. */
export type BillForThread = {
  id: string
  /** Its title, by either name: a new session's bill can belong to the issue
   * of last session's of the same title. */
  title?: string
  content?: { Title?: string }
  /** The sub-issues AI picked, as stored on it (picks.ts). */
  subIssues?: unknown
  hearingIds?: string[]
  history?: { Action: string }[]
}

export type ThreadPointer = {
  issueKey: IssueKey
  eventId: number
  /** The bill heard at the hearing: the asked bill, or the one it was
   * reached through. */
  heard: string
  /** Whether the issue has the bill and not the hearing: it was sorted there
   * by its subject, and another committee heard it. */
  sorted?: true
  /** The issue of the committee that heard it, by the record; null where that
   * committee works on no one issue. */
  record: IssueKey | null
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

/** A bill's threads under a hearing: in the issues it was sorted into, if it
 * was, and then in each issue that holds the hearing, which lists the bill
 * too. None where there is neither. A hearing one committee held can be
 * listed by another issue too (issuesHolding). */
const under = (
  court: number,
  billId: string,
  { eventId, committeeCode }: HeardAt,
  homes: readonly IssueKey[]
): ThreadPointer[] => {
  const record = issueOfCommittee(committeeCode)
  const holding = issuesHolding({ id: eventId, committeeCode }).map(
    issue => issue.key
  )
  return Array.from(new Set([...homes, ...holding])).map(issueKey => ({
    issueKey,
    eventId,
    heard: billId,
    ...(!holding.includes(issueKey) && { sorted: true as const }),
    record
  }))
}

/** The issues of a bill's sub-issues (homesOf). None where the lists of sorted
 * bills can't be fetched: the bill is then where its hearing is. */
export const homesOfBill = (
  court: number,
  {
    id,
    title,
    content,
    subIssues
  }: Pick<BillForThread, "id" | "title" | "content" | "subIssues">
): Promise<IssueKey[]> =>
  homesOf(court, {
    id,
    title: title ?? content?.Title ?? "",
    picked: readPicks(subIssues)
  }).catch(() => [])

/**
 * The threads of a bill that was itself heard, by the hearings on its
 * record: those of the first hearing an issue holds or, with `every`, those
 * of each.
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
  readers: ThreadReaders,
  every: boolean
): Promise<ThreadPointer[]> {
  const named = bill.hearingIds ?? []
  const threads: ThreadPointer[] = []
  const homes = await homesOfBill(court, bill)
  let own = false
  for (const hearingId of named) {
    const eventId = eventIdOf(hearingId)
    if (eventId === null) continue
    const committeeCode = await readers.committeeOf(eventId)
    if (committeeCode === undefined) continue
    own = true
    threads.push(...under(court, bill.id, { eventId, committeeCode }, homes))
    if (threads.length > 0 && !every) return threads
  }
  if (named.length === 0 || own || !readers.heardAt) return threads
  for (const hearing of await readers.heardAt(bill.id)) {
    threads.push(...under(court, bill.id, hearing, homes))
    if (threads.length > 0 && !every) return threads
  }
  return threads
}

/**
 * What `find` gives for a bill or, where it gives nothing, for the first of
 * the bills its record names that it gives something for: those bills, then
 * the bills those name, a step at a time. Null where it finds nothing.
 */
export async function throughRecord<B extends BillForThread, T>(
  bill: B,
  read: (id: string) => Promise<B | undefined>,
  find: (bill: B) => Promise<T | null>
): Promise<T | null> {
  const seen = new Set([bill.id])
  let frontier = [bill]
  for (let step = 0; step <= STEPS && frontier.length > 0; step++) {
    for (const candidate of frontier) {
      const found = await find(candidate)
      if (found !== null) return found
    }
    const next = frontier
      .flatMap(b => (b.history ?? []).flatMap(h => lineageRefs(h.Action)))
      .filter(id => !seen.has(id) && (seen.add(id), true))
      .slice(0, PER_STEP)
    frontier = (await Promise.all(next.map(id => read(id)))).flatMap(
      b => b ?? []
    )
  }
  return null
}

const follow = async (
  court: number,
  bill: BillForThread,
  readers: ThreadReaders,
  every: boolean
) =>
  (await throughRecord(bill, readers.bill, async candidate => {
    const threads = await placed(court, candidate, readers, every)
    return threads.length > 0 ? threads : null
  })) ?? []

/** The thread a bill is part of, or null where none of the bills it leads
 * back to was heard at a hearing an issue holds. */
export const threadOfBill = async (
  court: number,
  bill: BillForThread,
  readers: ThreadReaders
): Promise<ThreadPointer | null> =>
  (await follow(court, bill, readers, false))[0] ?? null

/** Every page a bill's thread has, the one its own page names first: under
 * each hearing that heard it (or that heard the bill it leads back to), and
 * under each issue that holds the hearing. */
export const threadsOfBill = (
  court: number,
  bill: BillForThread,
  readers: ThreadReaders
): Promise<ThreadPointer[]> => follow(court, bill, readers, true)

/** The issue a bill is in by its committee: the one that heard it or, before any
 * did, the one that has it now. Null where that works on no one issue. */
export const committeeIssueOf = (
  bill: { currentCommittee?: { id?: string } },
  thread: Pick<ThreadPointer, "issueKey" | "record" | "sorted"> | null
): IssueKey | null =>
  thread
    ? thread.record ?? (thread.sorted ? null : thread.issueKey)
    : issueOfCommittee(bill.currentCommittee?.id)

/** The issue a bill's page names first: its thread's, or else the first it was
 * sorted into (`homes`), or that of the committee that has the bill now; null
 * where it has none of them. */
export const issueOfBill = (
  bill: { currentCommittee?: { id?: string } },
  thread: Pick<ThreadPointer, "issueKey"> | null,
  homes: readonly IssueKey[] = []
): IssueKey | null =>
  thread?.issueKey ?? homes[0] ?? issueOfCommittee(bill.currentCommittee?.id)
