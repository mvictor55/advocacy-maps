import { Bill, getBill } from "../db/bills"
import { loadDoc } from "../db/common"
import { hearingLabel } from "../getStarted/hearings"
import { isIssue, issueOf } from "../getStarted/issues"
import { CatalogHearing, issueHolds, listIssueMenu } from "./catalog"
import { agendaBills } from "./grouping"
import { findIssue } from "./issues"
import { heardIn, listProposals, Proposal } from "./proposals"
import {
  AsideNumber,
  Petition,
  proposalStands,
  SetAside
} from "../../functions/src/shared"
import { billView, HearingDoc, transcriptsOf } from "./load"
import { addBallotRecords, petitionOf } from "./petition"
import type { Stage } from "./stage"
import { asPetition } from "./standing"
import {
  listTestimony,
  rollUp,
  TestimonyRecord,
  TestimonyView
} from "./testimony"
import {
  deriveThreads,
  lineageLinks,
  Thread,
  ThreadBill,
  ThreadLink,
  unknownRefs
} from "./threads"
import type { IssueBill, IssueHearing } from "./types"

/** A thread as a hearing's page shows it (threads.ts). */
export type ThreadView = {
  /** The first heard bill's id: the thread's anchor on the page. */
  id: string
  /** The bill that carries the thread now; its title names the thread. */
  carriedBy: IssueBill
  /** The agenda's bills in the thread, in the agenda's order. */
  heard: IssueBill[]
  /** Bill numbers the thread moved to that were not on the agenda. */
  later: IssueBill[]
  links: ThreadLink[]
  /** The furthest stage any of the thread's bills reached that is not set
   * aside (functions/src/shared/stands.ts). */
  stage: Stage
  /** How it was set aside, where every number it has was. */
  end: SetAside | null
  /** The numbers of it that were set aside, and how. */
  aside: AsideNumber[]
  /** Where it stands with the voters, for an initiative petition
   * (petition.ts); null for any other. */
  petition?: Petition | null
  /** Testimony on MAPLE filed on any of the thread's bill numbers, each
   * text once (testimony.ts); empty where the list could not be read. */
  testimony: TestimonyView[]
  /** Published testimony on MAPLE across the thread's bills, as the bills
   * count it: a text filed on two numbers counts twice. */
  testimonyCount: number
}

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
  voices: { id: string; title: string; testimony: TestimonyView[] }[]
  billCount: number
  /** Whether the hearing has been held. */
  held: boolean
  /** False where the testimony search could not be reached, so none is
   * listed though the bills may have some. */
  testimonyListed: boolean
}

/** How many times a hearing's threads are followed on to bills not yet
 * read, and how many such bills are read in all: enough for a bill redrafted
 * in committee, again in Ways and Means and again on the floor, and a bound
 * on a page's reads. */
const MAX_STEPS = 5
const MAX_LATER = 40

const threadBill = (id: string, title: string, bill?: Bill): ThreadBill => {
  const history = bill?.history ?? []
  return {
    id,
    title,
    actions: history.map(h => h.Action),
    branches: history.map(h => h.Branch),
    lastDate: history[history.length - 1]?.Date ?? null,
    testimony: bill?.testimonyCount ?? 0,
    cosigns: bill?.cosignCount ?? 0,
    city: bill?.city ?? null
  }
}

/** The bills a hearing's threads lead to beyond its agenda, read a step at
 * a time. A bill MAPLE has no copy of is skipped; its thread keeps its
 * number. */
async function followLineage(court: number, heard: ThreadBill[]) {
  const known = new Map(heard.map(b => [b.id, b]))
  const later = new Map<string, Bill>()
  const tried = new Set<string>()
  for (let step = 0; step < MAX_STEPS; step++) {
    const next = unknownRefs(known)
      .filter(id => !tried.has(id))
      .slice(0, MAX_LATER - tried.size)
    if (next.length === 0) break
    const found = await Promise.all(next.map(id => getBill(court, id)))
    next.forEach((id, i) => {
      tried.add(id)
      const bill = found[i]
      if (!bill) return
      later.set(id, bill)
      known.set(id, threadBill(id, bill.content?.Title?.trim() ?? "", bill))
    })
  }
  return later
}

/** A proposal as its issue lists it (proposals.ts): every number it has, and
 * the bill that carries it. */
export type ListedAs = Pick<Proposal, "id" | "numbers" | "billId">

/**
 * A hearing's thread with the numbers its proposal has beyond the hearing. An
 * issue lists a proposal with bills no hearing heard, filed under its title,
 * and with those of other hearings; its own page says the same of it. Any
 * other thread is left as it is.
 */
export function withListed(
  thread: Thread,
  { id, numbers, billId }: ListedAs,
  bills: Map<string, ThreadBill>
): Thread {
  const own = new Set([...thread.heard, ...thread.later])
  if (!own.has(id)) return thread
  const more = numbers.filter(number => !own.has(number))
  const all = new Set([...own, ...more])
  const title = (id: string) =>
    (bills.get(id)?.title ?? "").replace(/\W+/g, " ").trim().toLowerCase()
  const links = more.flatMap((number): ThreadLink[] => {
    const bill = bills.get(number)
    const named = bill ? lineageLinks(bill).filter(l => all.has(l.to)) : []
    if (named.length > 0) return named
    const same = [...own].find(id => title(id) && title(id) === title(number))
    return same ? [{ kind: "title", from: same, to: number }] : []
  })
  return {
    ...thread,
    later: [...thread.later, ...more],
    links: [...thread.links, ...links],
    carriedBy: all.has(billId) ? billId : thread.carriedBy
  }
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

/** A hearing as read for its pages: the hearing, the bills on its agenda,
 * and the threads the record joins them into, each followed on to the bill
 * numbers it moved to. */
export type AgendaRead = {
  issue: HearingPageProps["issue"]
  /** Whether the issue has only some of the bills heard, sorted under it, and
   * not the hearing. */
  outside: boolean
  hearing: IssueHearing
  /** The committee's name for what the hearing covered; null where it gave
   * none. */
  name: string | null
  held: boolean
  billCount: number
  /** Published testimony on MAPLE across the agenda's bills. */
  testimonyCount: number
  threads: Thread[]
  /** The threads as an issue's page lists them. */
  proposals: Proposal[]
  /** A bill of the agenda or of a thread, as the pages show it. */
  view: (id: string) => IssueBill
  /** MAPLE's copy of such a bill; undefined where it has none. */
  billOf: (id: string) => Bill | undefined
  /** A thread as the pages show it, with the testimony filed on its bills
   * out of `filed`. */
  threadView: (thread: Thread, filed: TestimonyRecord[]) => ThreadView
}

/**
 * Reads a hearing under an issue: its event, every bill on its agenda and
 * the bills those lead to. Null where MAPLE has no record of the hearing, it
 * was another session's or the issue doesn't have it. `sorted` asks for it as
 * the hearing of a bill sorted under the issue, which any committee can have
 * held. `as` is a proposal as its issue lists it, whose thread here is to have
 * the same numbers and be carried by the same bill (withListed).
 */
export async function readAgenda(
  court: number,
  issueId: string,
  eventId: number,
  sorted = false,
  as?: ListedAs
): Promise<AgendaRead | null> {
  const hearingId = `hearing-${eventId}`
  const doc = (await loadDoc(`events/${hearingId}`)) as HearingDoc | undefined
  if (!doc) return null
  // A few hearings have no session on record; any other has its pages under
  // its own.
  const session = doc.content?.HearingHost?.GeneralCourtNumber
  if (session && session !== court) return null
  const listed = issueOfHearing(
    court,
    issueId,
    eventId,
    doc.content?.HearingHost?.CommitteeCode ?? null
  )
  const issue = listed ?? (sorted ? { id: issueId, court, name: null } : null)
  if (!issue) return null

  const entries = agendaBills(doc.content?.HearingAgendas)
  const docs = await Promise.all(entries.map(e => getBill(e.court, e.id)))
  const heard = entries.map((e, i) => threadBill(e.id, e.title, docs[i]))
  const later = await followLineage(court, heard)
  const onAgenda = new Set(entries.map(e => e.id))
  const listedToo = (as?.numbers ?? []).filter(
    id => !onAgenda.has(id) && !later.has(id)
  )
  const read = await Promise.all(listedToo.map(id => getBill(court, id)))
  listedToo.forEach((id, i) => {
    const bill = read[i]
    if (bill) later.set(id, bill)
  })

  const views = new Map<string, IssueBill>(
    entries.map((e, i) => [e.id, billView(e, docs[i])])
  )
  const view = (id: string): IssueBill => {
    const known = views.get(id)
    if (known) return known
    const bill = later.get(id)
    const made = billView(
      { id, court, title: bill?.content?.Title?.trim() ?? "" },
      bill
    )
    views.set(id, made)
    return made
  }
  const billOf = (id: string) => {
    const at = entries.findIndex(e => e.id === id)
    return at >= 0 ? docs[at] : later.get(id)
  }

  const followed = [...later].map(([id, bill]) =>
    threadBill(id, bill.content?.Title?.trim() ?? "", bill)
  )
  await addBallotRecords(court, [...heard, ...followed])
  const bills = new Map([...heard, ...followed].map(b => [b.id, b]))
  const threads = deriveThreads(heard, followed).map(thread =>
    as ? withListed(thread, as, bills) : thread
  )

  const startsAt = doc.startsAt?.toMillis() ?? 0
  const held = startsAt > 0 && startsAt < Date.now()

  const threadView = (thread: Thread, filed: TestimonyRecord[]): ThreadView => {
    const ids = [...thread.heard, ...thread.later]
    const petition = petitionOf(bills.get(thread.carriedBy))
    const { stage, end, aside } = proposalStands(
      ids,
      bills,
      heardIn(thread.heard, bills, held)
    )
    return {
      id: thread.heard[0],
      carriedBy: view(thread.carriedBy),
      heard: thread.heard.map(view),
      later: thread.later.map(view),
      links: thread.links,
      stage: asPetition(petition, stage, null).stage,
      end,
      aside,
      petition,
      testimony: rollUp(filed.filter(t => ids.includes(t.billId))),
      testimonyCount: ids.reduce(
        (n, id) => n + (view(id).counts?.total ?? 0),
        0
      )
    }
  }

  return {
    issue,
    outside: !listed,
    hearing: {
      id: hearingId,
      eventId,
      startsAt,
      committeeName: doc.content?.Name ?? null,
      transcripts: transcriptsOf(doc)
    },
    name:
      hearingLabel(
        (doc.content?.HearingAgendas ?? []).map(a => a.Topic ?? ""),
        doc.content?.Description ?? undefined
      ) || null,
    held,
    billCount: entries.length,
    testimonyCount: entries.reduce(
      (n, e) => n + (views.get(e.id)?.counts?.total ?? 0),
      0
    ),
    threads,
    proposals: listProposals(
      [
        {
          id: eventId,
          startsAt,
          committee: doc.content?.Name ?? null,
          committeeCode: doc.content?.HearingHost?.CommitteeCode ?? null,
          label: "",
          billIds: entries.map(e => e.id)
        }
      ],
      bills
    ),
    view,
    billOf,
    threadView
  }
}

/** The published testimony on the bills of some threads that have any, in
 * one search; null where the search could not be reached. */
export const testimonyOn = (
  court: number,
  read: AgendaRead,
  threads: Thread[]
) =>
  listTestimony(
    court,
    threads
      .flatMap(t => [...t.heard, ...t.later])
      .filter(id => (read.view(id).counts?.total ?? 0) > 0)
  ).catch(() => null)

/**
 * Everything a hearing's page renders, resolved server-side: the hearing, the
 * bills on its agenda, and the threads the legislature's record joins them
 * into, each followed on to the bill numbers it moved to. Null where MAPLE
 * has no record of the hearing or the issue doesn't have it.
 */
export async function loadHearingPage(
  court: number,
  issueId: string,
  eventId: number
): Promise<HearingPageProps | null> {
  const [read, menu] = await Promise.all([
    readAgenda(court, issueId, eventId),
    findIssue(court, issueId) ? [] : listIssueMenu(court, issueId)
  ])
  if (!read) return null
  // Testimony is read only for the bills that have some.
  const filed = await testimonyOn(court, read, read.threads)
  const voices = read.threads
    .map(thread => read.threadView(thread, filed ?? []))
    .filter(thread => thread.testimony.length > 0)
    .map(({ id, carriedBy, testimony }) => ({
      id,
      title: carriedBy.title,
      testimony
    }))
  return {
    issue: read.issue,
    hearing: read.hearing,
    name: read.name,
    menu,
    proposals: read.proposals,
    voices,
    billCount: read.billCount,
    held: read.held,
    testimonyListed: filed !== null
  }
}
