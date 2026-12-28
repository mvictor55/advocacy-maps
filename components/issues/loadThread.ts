import { conferenceName } from "../../functions/src/shared"
import { isShown } from "../conference/types"
import { listConferences } from "../db/conferences"
import { loadDoc } from "../db/common"
import { flags } from "../featureFlags"
import type { CommitteeRecommendation } from "../hearing/hearing"
import { DatedAction, JourneyStep, journeyOf } from "./journey"
import { LineageChart, lineageChartOf } from "./lineageChart"
import {
  HearingPageProps,
  readAgenda,
  testimonyOn,
  ThreadView
} from "./loadHearing"
import { petitionOf } from "./petition"
import { codesIn, reportsOf, ThreadReport } from "./reports"
import type { Stage } from "./stage"
import { End, endOf } from "./standing"
import { SynthesisRecord, synthesisFor } from "./synthesis"
import { compareTexts, TextComparison } from "./textChanges"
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

/** Another thread of the same hearing, as a thread's page links to it. */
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
  /** The committee's name for what the hearing covered: the sub-issue. */
  hearingName: string | null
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
  /** The hearing's other threads that join bills or moved, furthest along
   * first; at most six. */
  neighbors: ThreadNeighbor[]
  /** How many threads and bills heard alone the hearing has in all. */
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

/**
 * Everything a thread's page renders. `billId` is any bill of the thread.
 * The page's address names the thread by its first bill heard, so a thread
 * asked for by another of its bills comes back as `{ moved }`, the id to
 * send the reader to. Null where the hearing isn't the issue's, or no
 * thread of it has the bill.
 */
export async function loadThreadPage(
  court: number,
  issueId: string,
  eventId: number,
  billId: string
): Promise<ThreadPageProps | { moved: string } | null> {
  const read = await readAgenda(court, issueId, eventId)
  if (!read) return null
  const thread = read.threads.find(
    t => t.heard.includes(billId) || t.later.includes(billId)
  )
  if (!thread) return null
  if (thread.heard[0] !== billId) return { moved: thread.heard[0] }

  const ids = [...thread.heard, ...thread.later]
  const recommended = ids.map(id => ({
    id,
    recommendations: (
      read.billOf(id)?.content as
        | { CommitteeRecommendations?: CommitteeRecommendation[] }
        | undefined
    )?.CommitteeRecommendations
  }))
  const [filed, conference, names] = await Promise.all([
    testimonyOn(court, read, [thread]),
    conferenceOn(court, ids),
    namesFor(court, codesIn(recommended))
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
