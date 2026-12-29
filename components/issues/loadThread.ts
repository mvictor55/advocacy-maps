import {
  CHECKED_PLACES,
  conferenceName,
  coversOf,
  goesBySubIssues,
  homeOf,
  homeOfAny,
  issueOfCommittee,
  MANY_SUBJECTS,
  PRIOR_COURT,
  subIssueOf
} from "../../functions/src/shared"
import { isShown } from "../conference/types"
import { listConferences } from "../db/conferences"
import { getBill } from "../db/bills"
import { loadDoc } from "../db/common"
import { flags } from "../featureFlags"
import { getHearing, listHearingsWith } from "../getStarted/hearings"
import { isIssue, IssueKey } from "../getStarted/issues"
import type { CommitteeRecommendation } from "../hearing/hearing"
import { PartId, proposalHref, readPart, threadHref } from "./address"
import { readIssue } from "./catalog"
import { DatedAction, JourneyStep, journeyOf } from "./journey"
import { LineageChart, lineageChartOf } from "./lineageChart"
import {
  HearingPageProps,
  ListedAs,
  readAgenda,
  testimonyOn,
  ThreadView
} from "./loadHearing"
import { petitionOf } from "./petition"
import { codesIn, reportsOf, ThreadReport } from "./reports"
import type { Proposal } from "./proposals"
import { recordHearing, sentTo } from "./record"
import type { Stage } from "./stage"
import { End, endOf } from "./standing"
import { SynthesisRecord, synthesisFor } from "./synthesis"
import { compareTexts, TextComparison } from "./textChanges"
import { hasRecord, ThreadRecordRead } from "./ThreadRecord"
import type { IssueConference, IssueHearing } from "./types"
import { ThreadVote, votesOf } from "./votes"

/** Two of a thread's bill numbers that the record ties, and what differs
 * between their texts (textChanges.ts). `to` is the bill the tie points to:
 * the later text. */
export type TextPair = {
  from: string
  to: string
  counts: TextComparison["counts"]
  words: TextComparison["words"]
}

/** Another thread of the same part, as a thread's page links to it. */
export type ThreadNeighbor = {
  id: string
  /** The title of the bill that carries it now. */
  title: string
  billId: string
  stage: Stage
  /** How it was set aside, where it was (standing.ts). */
  end: End | null
}

export type ThreadPageProps = {
  issue: HearingPageProps["issue"]
  hearing: IssueHearing
  /** The committee's name for what the hearing covered. */
  hearingName: string | null
  /** The part of the issue it is under, where the issue goes by sub-issues:
   * no name for the bills that fit none and those not sorted yet, which go
   * by the site's words. Null where its part is the hearing. */
  part: { id: PartId; name: string | null; covers?: string | null } | null
  /** What the Legislature's record says of it, where an issue it is in shows
   * the record (functions/src/shared/issueRecord.ts); null for any other. */
  record?: ThreadRecordRead | null
  /** Whether another committee heard it and it was sorted under the issue, so
   * that the hearing is no part of the issue. */
  outside: boolean
  /** Whether the hearing has been held. */
  held: boolean
  thread: ThreadView
  /** What the proposal would do, as MAPLE's summary of one of the thread's
   * bills has it: the bill that carries it now where that has one, else the
   * first bill heard that has. Null where none has. */
  summary: { billId: string; text: string } | null
  /** The thread's record in date order (journey.ts). */
  journey: JourneyStep[]
  /** The thread's bill numbers over time (lineageChart.ts); null where no
   * bill has a dated history. */
  chart: LineageChart | null
  /** The roll calls on any of the thread's bill numbers (votes.ts). */
  votes: ThreadVote[]
  /** The committee reports on the thread's bills, members named
   * (reports.ts). */
  reports: ThreadReport[]
  /** The synthesis of the testimony on the thread, where one has been
   * made (synthesis/). */
  synthesis: SynthesisRecord | null
  /** The pairs of bill numbers the record ties whose two texts MAPLE has,
   * compared, in the order the ties were made. */
  texts: TextPair[]
  /** The conference committee on one of the thread's bills, if the site
   * shows one. */
  conference: IssueConference | null
  /** False where the testimony search could not be reached. */
  testimonyListed: boolean
  /** The part's other threads, furthest along first; at most six. A
   * hearing's are those that join bills or moved. */
  neighbors: ThreadNeighbor[]
  /** How many threads and bills heard alone the part has in all. */
  threadCount: number
}

const NEIGHBORS = 6
const STAGE_ORDER: Stage[] = [
  "filed",
  "hearing",
  "reported",
  "passedOne",
  "passedBoth",
  "conference",
  "toGovernor",
  "law"
]

/** The conference on any of a thread's bills. A conference names the two
 * bills it reconciles; the session's conferences are few, so they are read
 * in one go. One that can't be read leaves the page without it. */
async function conferenceOn(
  court: number,
  ids: string[]
): Promise<IssueConference | null> {
  if (!flags().conferences) return null
  const all = await listConferences(court).catch(() => [])
  const found = all.find(
    c =>
      isShown(c) &&
      (ids.includes(c.senateBillId ?? "") || ids.includes(c.houseBillId ?? ""))
  )
  return found
    ? {
        court: found.court,
        id: found.id,
        name: conferenceName(found),
        status: found.status
      }
    : null
}

/**
 * The names behind the committee and member codes in a thread's reports. A
 * committee's record lists its members by code and name; a member who has
 * left the committee since is read from the member's own record. A name
 * that can't be read is left out, and the page shows the code.
 */
async function namesFor(
  court: number,
  codes: { committees: string[]; members: string[] }
) {
  const read = (path: string) => loadDoc(path).catch(() => undefined)
  const committees = new Map<string, string>()
  const members = new Map<string, string>()
  await Promise.all(
    codes.committees.map(async code => {
      const doc = await read(`generalCourts/${court}/committees/${code}`)
      const name = doc?.content?.FullName
      if (typeof name === "string") committees.set(code, name)
      for (const m of (doc?.members ?? []) as { id?: string; name?: string }[])
        if (m.id && m.name) members.set(m.id, m.name)
    })
  )
  await Promise.all(
    codes.members
      .filter(code => !members.has(code))
      .map(async code => {
        const doc = await read(`generalCourts/${court}/members/${code}`)
        const name = doc?.content?.Name
        if (typeof name === "string") members.set(code, name)
      })
  )
  return {
    committee: (code: string) => committees.get(code),
    member: (code: string) => members.get(code)
  }
}

/** A proposal in an issue that goes by sub-issues, found by any of its bills:
 * the page it has, and the part it is under with the other proposals there. */
type Placed = {
  href: string
  /** Where its page is, for one that belongs to another issue: that issue,
   * and the hearing and the bill the page is made from. */
  home?: { issue: IssueKey; eventId: number; billId: string }
  /** Null for one that has no page here: another issue's, or one no
   * committee has heard. */
  page: {
    eventId: number
    billId: string
    part: PartId
    siblings: Proposal[]
    /** Its numbers and the bill that carries it, as the issue lists it. */
    as: ListedAs
  } | null
}

/** Whether a bill was sorted under an issue (homeOf). */
export async function sortedUnder(
  court: number,
  key: string,
  billId: string
): Promise<boolean> {
  const title = async () =>
    (await getBill(court, billId))?.content?.Title?.trim() ?? ""
  return (
    (await homeOf(court, { id: billId, title: "" })) === key ||
    // A new session's bill is told by its title.
    (court > PRIOR_COURT &&
      (await homeOf(court, { id: billId, title: await title() })) === key)
  )
}

/**
 * Finds a proposal in an issue that goes by sub-issues. Its page can be asked
 * for by any of its bills, under any part or hearing: whatever once named it
 * still leads to it. Null where the issue has no proposal with the bill.
 */
export async function findProposal(
  court: number,
  key: IssueKey,
  billId: string
): Promise<Placed | null> {
  const find = async (sorted?: string) => {
    const { proposals } = await readIssue(court, key, sorted)
    return {
      proposals,
      found: proposals?.find(p => p.numbers.includes(billId))
    }
  }
  let { proposals, found } = await find()
  // One that another committee has is found by a search, which can fail. The
  // bill's own page knows its issue all the same, and links here.
  if (!found && (await sortedUnder(court, key, billId)))
    ({ proposals, found } = await find(billId))
  if (!found) return null
  const { under, hearingId } = found
  const href = proposalHref(court, key, found)
  if (hearingId === null) return { href, page: null }
  if (under && under.issue !== key)
    return {
      href,
      home: { issue: under.issue, eventId: hearingId, billId: found.id },
      page: null
    }
  const part = under?.part ?? null
  return {
    // Where the bills could not be sorted, the page is with those that are
    // not sorted yet.
    href: threadHref(court, key, part, found.id),
    page: {
      eventId: hearingId,
      billId: found.id,
      part,
      as: { id: found.id, numbers: found.numbers, billId: found.billId },
      siblings: proposals!.filter(
        p => p !== found && p.under?.issue === key && p.under.part === part
      )
    }
  }
}

/** Where a proposal's page is that an address names by a hearing under an
 * issue without it, or without it any more: under the issue of the committee
 * that held the hearing. Null where that is no other issue. */
async function underItsHearing(
  court: number,
  issueId: string,
  eventId: PartId,
  billId: string
): Promise<{ moved: string } | null> {
  const hearing = eventId ? await getHearing(eventId).catch(() => null) : null
  const owner =
    hearing?.court === court ? issueOfCommittee(hearing.committeeCode) : null
  if (!hearing || !owner || owner === issueId) return null
  if (!goesBySubIssues(court))
    return { moved: threadHref(court, owner, hearing.id, billId) }
  const there = await findProposal(court, owner, billId)
  return there && { moved: there.href }
}

/** Where a proposal's page is that an address names under an issue without it:
 * under the issue its bill is sorted into. Bills are sorted by hand and can be
 * moved to another issue, and a link to where one was still leads to it. */
async function underItsSubject(
  court: number,
  issueId: string,
  billId: string
): Promise<{ moved: string } | null> {
  const home = await homeOf(court, { id: billId, title: "" })
  if (!home || home === issueId) return null
  const there = await findProposal(court, home, billId)
  return there && { moved: there.href }
}

/**
 * A thread's page by its address: the part of the issue, as the address
 * writes it, and any bill of the thread. A thread has one address
 * (address.ts), and any other comes back as `{ moved }`, the address to send
 * the reader to. Null where there is no such thread.
 */
export async function loadThreadAt(
  court: number,
  issueId: string,
  segment: string,
  billId: string
): Promise<ThreadPageProps | { moved: string } | null> {
  const asked = readPart(segment)
  if (asked === undefined) return null
  if (!isIssue(issueId) || !goesBySubIssues(court)) {
    if (!asked) return null
    const page = await loadThreadPage(court, issueId, asked, billId, {
      sorted: await sortedUnder(court, issueId, billId)
    })
    if (!page) return underItsHearing(court, issueId, asked, billId)
    if (!("moved" in page)) return page
    const { moved, home } = page
    if (!home || !goesBySubIssues(court))
      return { moved: threadHref(court, home ?? issueId, asked, moved) }
    const there = await findProposal(court, home, moved)
    return there && { moved: there.href }
  }
  const found = await findProposal(court, issueId, billId)
  if (!found)
    return (
      (await underItsHearing(court, issueId, asked, billId)) ??
      underItsSubject(court, issueId, billId)
    )
  const { href, page: at } = found
  if (!at || threadHref(court, issueId, asked, billId) !== href)
    return { moved: href }
  const page = await loadThreadPage(court, issueId, at.eventId, at.billId, {
    sorted: true,
    as: at.as
  })
  if (!page || "moved" in page) return null
  const shown = page.record && hasRecord(page.record, issueId, at.part)
  return {
    ...page,
    outside: false,
    part: {
      id: at.part,
      name: (at.part && subIssueOf(at.part)?.name) || null,
      ...(shown && {
        covers: (at.part && (await coversOf())[at.part]) || null
      })
    },
    record: shown ? page.record : null,
    // Bills that fit no part, those that cover many subjects and those not
    // sorted have nothing in common.
    neighbors:
      at.part && at.part !== MANY_SUBJECTS
        ? at.siblings
            .filter(p => p.hearingId !== null)
            .slice(0, NEIGHBORS)
            .map(({ id, title, billId, stage, end }) => ({
              id,
              title,
              billId,
              stage,
              end
            }))
        : [],
    threadCount: at.siblings.length + 1
  }
}

/**
 * Everything a thread's page renders, by its hearing. `billId` is any bill of
 * the thread. The page's address names the thread by its first bill heard, so
 * a thread asked for by another of its bills comes back as `{ moved }`, the
 * id to send the reader to; so does one that belongs to another issue, with
 * that issue (`home`). Null where the hearing isn't the issue's, unless the
 * bill was `sorted` under it, or no thread of the hearing has the bill. `as`
 * is the proposal as its issue lists it (loadHearing.ts).
 */
export async function loadThreadPage(
  court: number,
  issueId: string,
  eventId: number,
  billId: string,
  { sorted = false, as }: { sorted?: boolean; as?: ListedAs } = {}
): Promise<ThreadPageProps | { moved: string; home?: IssueKey } | null> {
  const read = await readAgenda(court, issueId, eventId, sorted, as)
  if (!read) return null
  const thread = read.threads.find(
    t => t.heard.includes(billId) || t.later.includes(billId)
  )
  if (!thread) return null
  const ids = [...thread.heard, ...thread.later]
  const home = isIssue(issueId)
    ? await homeOfAny(
        court,
        ids.map(id => ({ id, title: read.view(id).title }))
      ).catch(() => null)
    : null
  if (home && home !== issueId) return { moved: thread.heard[0], home }
  if (thread.heard[0] !== billId) return { moved: thread.heard[0] }

  const recommended = ids.map(id => ({
    id,
    recommendations: (
      read.billOf(id)?.content as
        | { CommitteeRecommendations?: CommitteeRecommendation[] }
        | undefined
    )?.CommitteeRecommendations
  }))
  const [filed, conference, names, hearings] = await Promise.all([
    testimonyOn(court, read, [thread]),
    conferenceOn(court, ids),
    namesFor(court, codesIn(recommended)),
    // Whichever committees heard any of its bills. A page is shown without
    // them where the search can't be reached.
    goesBySubIssues(court)
      ? listHearingsWith(court, ids).catch(() => null)
      : null
  ])

  const histories = ids.map(id => ({
    id,
    heard: thread.heard.includes(id),
    history: read.billOf(id)?.history ?? []
  }))
  const dated = histories.map(bill => ({
    ...bill,
    petition: petitionOf({ actions: bill.history.map(h => h.Action) }) !== null,
    history: bill.history.map(
      (h): DatedAction => ({
        date: h.Date ?? null,
        branch: h.Branch,
        action: h.Action
      })
    )
  }))
  const startsAt = read.hearing.startsAt
  const hearingDay = startsAt
    ? // The day in Massachusetts, where the hearing was.
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/New_York"
      }).format(new Date(startsAt))
    : null

  const summaryOf = (id: string) => {
    const text = read.billOf(id)?.summary?.trim()
    return text ? { billId: id, text } : null
  }

  const chart = lineageChartOf(dated)
  const textOf = (id: string) =>
    read.billOf(id)?.content?.DocumentText?.trim() ?? ""
  const texts = (chart?.ties ?? []).flatMap((tie): TextPair[] => {
    const [from, to] = [textOf(tie.from), textOf(tie.to)]
    if (!from || !to) return []
    const { counts, words } = compareTexts(from, to)
    return [{ from: tie.from, to: tie.to, counts, words }]
  })

  const view = read.threadView(thread, filed ?? [])
  const numbers = Array.from(new Set([thread.carriedBy, ...ids]))
  const latest = view.carriedBy.latestAction
  const record: ThreadRecordRead | null = hearings && {
    hearings: hearings.flatMap(hearing => {
      const told = recordHearing(hearing)
      return told ? [{ id: hearing.id, ...told }] : []
    }),
    sentTo:
      hearings.length > 0
        ? null
        : sentTo(
            histories.map(({ history }) => ({
              actions: history.map(h => h.Action),
              dates: history.map(h => h.Date ?? null)
            }))
          ),
    bills: numbers.map(id => ({
      id,
      sponsor: read.billOf(id)?.content?.PrimarySponsor?.Name?.trim() || null
    })),
    latest: latest && { date: latest.date, action: latest.action },
    checked: ids.some(id => CHECKED_PLACES.has(`${court}-${id}`))
  }
  const neighbors = read.threads
    .filter(t => t !== thread)
    .map(t => read.threadView(t, []))
    .filter(
      t =>
        t.heard.length + t.later.length > 1 ||
        STAGE_ORDER.indexOf(t.stage) >= STAGE_ORDER.indexOf("reported")
    )
    // Stable, so threads level in stage keep the agenda's order.
    .sort((a, b) => STAGE_ORDER.indexOf(b.stage) - STAGE_ORDER.indexOf(a.stage))
    .slice(0, NEIGHBORS)
    .map(
      (t): ThreadNeighbor => ({
        id: t.id,
        title: t.carriedBy.title,
        billId: t.carriedBy.id,
        stage: t.stage,
        end: endOf(t)
      })
    )

  return {
    issue: read.issue,
    hearing: read.hearing,
    hearingName: read.name,
    part: null,
    record,
    outside: read.outside,
    held: read.held,
    thread: view,
    summary:
      summaryOf(thread.carriedBy) ??
      thread.heard.map(summaryOf).find(Boolean) ??
      null,
    journey: journeyOf(dated, {
      date: read.held ? hearingDay : null,
      heard: read.held ? thread.heard : []
    }),
    chart,
    texts,
    synthesis: synthesisFor(court, eventId, thread.heard[0]),
    votes: votesOf(court, histories),
    reports: reportsOf(recommended, names),
    conference,
    testimonyListed: filed !== null,
    neighbors,
    threadCount: read.threads.length
  }
}
