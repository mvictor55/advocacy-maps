import {
  Apart,
  BillStatus,
  byNumber,
  chosenIn,
  committeeInText,
  correctionOf,
  Difference,
  differencesAmong,
  hasSavedProposals,
  issueOfCommittee,
  MANY_SUBJECTS,
  ONE_PERSON,
  Move,
  numbersWith,
  Petition,
  RECORD_CORRECTIONS,
  RecordCorrection,
  savedDifferences,
  savedProposals,
  sponsorOf,
  subIssueOf,
  ThreadBill,
  Versions
} from "../../functions/src/shared"
import { omnibusOf } from "../../functions/src/shared/omnibus"
import { howMuch } from "../../functions/src/shared/omnibus/pieces"
import { Bill, getBill } from "../db/bills"
import { Label, labelsOf } from "./Labels"
import { loadDoc } from "../db/common"
import { listHearingsWith, TourHearing } from "../getStarted/hearings"
import type { IssueKey } from "../getStarted/issues"
import type { CommitteeRecommendation } from "../hearing/hearing"
import { maple } from "../links"
import { PartId, proposalHref } from "./address"
import { conferenceOn } from "./conferenceOn"
import type { BillFate } from "./fates"
import { hasProposal } from "./hasProposal"
import { readHistories, readWithLater } from "./histories"
import { DatedAction, JourneyStep, journeyOf } from "./journey"
import { LineageChart, lineageChartOf } from "./lineageChart"
import { billView, HearingDoc, transcriptsOf } from "./load"
import { lawsOfBills, LawsView } from "./laws"
import { Neighbor, readNeighbors } from "./neighbors"
import { petitionOf } from "./petition"
import { carrierOf, InCarrier, insideKeyOf, loadInCarriers } from "./omnibus"
import type { ProposalRecordRead } from "./ProposalRecord"
import { billFate, proposalBills, toProposal, versionsOf } from "./proposals"
import { recordHearing, sentTo } from "./record"
import { codesIn, reportsOf, ThreadReport } from "./reports"
import { isOmnibus, placesOfProposal } from "./subIssues"
import { SynthesisRecord, synthesisFor } from "./synthesis"
import { listTestimony, rollUp, TestimonyView } from "./testimony"
import { compareTexts, TextComparison } from "./textChanges"
import type { IssueBill, IssueConference, IssueHearing } from "./types"
import { ThreadVote, votesOf } from "./votes"

/**
 * Everything a proposal's page shows, by any of its bills.
 *
 * A proposal is the bills with the same text. What came before it and after it
 * are proposals of their own, with their own pages and testimony; the page says
 * how the record leads from one to the next (functions/src/shared/proposals).
 */

/** One of the proposal's bills: what MAPLE has of it, and where it stands. */
export type ProposalBill = IssueBill &
  Pick<BillFate, "stage" | "end" | "went"> & {
    /** The last thing done to it, in the Legislature's words. */
    latest: BillStatus["latest"]
  }

/** A proposal another page is about. */
export type ProposalRef = { id: string; title: string }

/** The record's line that leads from one bill to another. */
export type MoveLine = Pick<Move, "how" | "action" | "on" | "date">

/** A bill that went into one of the proposal's. */
export type CameFrom = {
  bill: string
  /** Which of the proposal's bills it went into. */
  to: string
  /** The proposal it is a bill of, which keeps its own page. */
  proposal: ProposalRef
  line: MoveLine
  /** The testimony on that proposal, which stays there. */
  testimony: number
  amount: AmountIn
}

/** How many of a bill's sections are in the one that replaced it, of those
 * that count (functions/src/shared/omnibus/pieces.ts). Null for one that was
 * attached, or whose text MAPLE lacks. */
export type AmountIn = { found: number; of: number } | null

/** Where one of the proposal's bills went. */
export type WentTo = {
  bill: string
  to: string
  /** Null for a bill MAPLE has no copy of. */
  proposal: ProposalRef | null
  line: MoveLine
  /** Whether that is one of the proposal's own: the same text under a new
   * number. */
  within: boolean
  /** How many other bills were rewritten as the same new draft, or attached to
   * the same bill, with it. */
  others: number
  /** The bill that carries it now and where it stands: the same one, or a
   * later one it went into in turn. */
  now: { proposal: ProposalRef; fate: BillFate } | null
  amount: AmountIn
}

/** A mistake in the record that MAPLE has put right, as the page tells it
 * (functions/src/shared/recordCorrections.ts). */
export type Correction = Pick<
  RecordCorrection,
  "bill" | "line" | "names" | "means" | "why"
>

/** One of its sub-issues, or its committee's issue for those that have none. */
export type ProposalPart = {
  issue: IssueKey
  /** No name for the bills that fit no sub-issue and those not sorted yet,
   * which go by the site's words. */
  id: PartId
  name: string | null
  /** Whether a person checked it. */
  checked: boolean
}

/** Two bills whose texts can be compared, and what differs (textChanges.ts):
 * two the record ties, `to` being the later; or two of the proposal's own. */
export type TextPair = {
  from: string
  to: string
  same: boolean
  counts: TextComparison["counts"]
  words: TextComparison["words"]
}

/** A hearing on the proposal, or on a bill that went into it. */
export type ProposalHearing = IssueHearing & {
  bills: string[]
  held: boolean
}

export type ProposalPageProps = {
  court: number
  /** The first of its bills by number, which its address names. */
  id: string
  /** What its address has in place of that, for one that was first seen inside
   * an omnibus proposal (functions/src/shared/omnibus). */
  insideKey: string | null
  /** The title of the bill furthest along. */
  title: string
  /** Its bills, the furthest along first. */
  bills: ProposalBill[]
  /** The bill that carries it now: the furthest along of its own or, where
   * those went into others, of the newest of those. */
  now: { proposal: ProposalRef; fate: BillFate }
  petition: Petition | null
  parts: ProposalPart[]
  came: CameFrom[]
  went: WentTo[]
  corrections: Correction[]
  /** Its bills and those they went into, which its followers follow. */
  numbers: string[]
  /** The bills it replaced, where they were two proposals or more, and those
   * attached to its bills. */
  joined: { replaced: string[]; attached: string[] }
  /** Whether it touches more than one sub-issue, or so many subjects that it
   * has none. */
  omnibus: boolean
  /** The page of the proposals in it, for a bill MAPLE has read for them. */
  inside: { title: string; href: string } | null
  /** What happened to it in the bills that carry it beside others. */
  inCarriers: InCarrier[]
  /** How its bills differ, as its page's table says it: none where they differ
   * in drafting alone, or not at all. */
  differences: Difference[]
  /** The laws it would change; null where its text names none. */
  laws: LawsView | null
  /** Bills with nearly the same text that were told apart from it. */
  apart: (Pick<Apart, "by" | "checked" | "who" | "why"> & { bill: string })[]
  record: ProposalRecordRead
  /** What kind of bill it is, where the site says so (Labels.tsx). */
  labels: Label[]
  /** What it would do, as MAPLE's summary of one of its bills has it; or of the
   * one bill it replaced, for a new draft without a summary. */
  summary: { billId: string; text: string } | null
  /** Its record in date order, with that of the bills before and after it. */
  journey: JourneyStep[]
  /** The same bills over time; null where none has a dated history. */
  chart: LineageChart | null
  hearings: ProposalHearing[]
  /** False where the hearings search could not be reached. */
  hearingsListed: boolean
  votes: ThreadVote[]
  reports: ThreadReport[]
  synthesis: { record: SynthesisRecord; eventId: number } | null
  texts: TextPair[]
  conference: IssueConference | null
  /** The testimony on its own bills. */
  testimony: TestimonyView[]
  /** False where the testimony search could not be reached. */
  testimonyListed: boolean
  /** Others of each sub-issue it is in. */
  neighbors: { part: ProposalPart; proposals: Neighbor[] }[]
}

/** The most bills before and after that are read whole. */
const READ_WHOLE = 24
/** The most of its own bills to compare with the first. */
const COMPARED = 4
const NEIGHBORS = 6

/**
 * The names behind the committee and member codes in the reports. A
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

/** The day in Massachusetts, where the hearings are. */
const dayOf = (time: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(
    new Date(time)
  )

const historyOf = (bill: ThreadBill | undefined): DatedAction[] =>
  (bill?.actions ?? []).map((action, i) => ({
    action,
    branch: bill?.branches?.[i] ?? "",
    date: bill?.dates?.[i] ?? null
  }))

const textOf = (bill: Bill | undefined) =>
  bill?.content?.DocumentText?.trim() ?? ""

/** How a proposal's bills differ: this session's are saved with the code, and a
 * later one's by the daily check (llm/same_proposal.py). None where they can't
 * be read. */
const readDifferences = async (
  court: number,
  own: string[]
): Promise<Difference[]> =>
  own.length < 2
    ? []
    : hasSavedProposals(court)
    ? savedDifferences(court, own)
    : loadDoc(`generalCourts/${court}/proposalDifferences/${own[0]}`)
        .then(doc => differencesAmong(doc?.differences ?? [], own))
        .catch(() => [])

/** The corrections to the record that bear on some bills. */
const correctionsOn = (
  own: readonly string[],
  bills: ReadonlyMap<string, ThreadBill>
): Correction[] =>
  RECORD_CORRECTIONS.filter(
    ({ bill, means }) =>
      (own.includes(bill) || own.includes(means)) &&
      // The same numbers are other bills in another session.
      bills.get(bill)?.actions.some(action => correctionOf(bill, action))
  ).map(({ bill, line, names, means, why }) => ({
    bill,
    line,
    names,
    means,
    why
  }))

const lineOf = ({ how, action, on, date }: Move): MoveLine => ({
  how,
  action,
  on,
  date
})

/** The issue of the committee that heard a proposal first or, before any did,
 * of the one that has it. */
const ownerOf = (
  hearings: TourHearing[],
  bills: (ThreadBill | undefined)[]
): IssueKey | null => {
  for (const code of [
    ...hearings.map(({ committeeCode }) => committeeCode),
    ...bills.map(bill => bill?.committee ?? null)
  ]) {
    const issue = issueOfCommittee(code)
    if (issue) return issue
  }
  return null
}

/** Where a proposal is among the issues, from its places: none for one nobody
 * has sorted whose committee works on no one issue, and none for one about one
 * person, which its label says. */
async function readParts(
  places: Awaited<ReturnType<typeof placesOfProposal>>,
  owner: IssueKey | null
): Promise<ProposalPart[]> {
  return places
    .filter(({ part }) => part !== ONE_PERSON)
    .flatMap(({ issue, part, checked = false }): ProposalPart[] => {
      const sorted = part ? subIssueOf(part) : undefined
      return issue
        ? [
            {
              issue,
              id: part,
              name: sorted?.name ?? null,
              checked
            }
          ]
        : []
    })
    .sort((a, b) => Number(b.issue === owner) - Number(a.issue === owner))
}

const refOf = (
  versions: Versions,
  bills: ReadonlyMap<string, ThreadBill>,
  id: string
): ProposalRef => {
  const { id: lead, title } = proposalBills(
    versions,
    bills,
    versions.leadOf(id)
  )
  return { id: lead, title }
}

/**
 * A proposal's page by any of its bills. One asked for by another than the
 * first comes back as `{ moved }`, the address to send the reader to, and so
 * does an order or a report, which has a bill's page alone. Null for a bill
 * MAPLE has no copy of. `at` is the key it was asked for by, where it was.
 */
export async function loadProposal(
  court: number,
  asked: string,
  at: string | null = null
): Promise<ProposalPageProps | { moved: string } | null> {
  const bills = await readWithLater(court, [asked])
  if (!bills.has(asked)) {
    // The first of a proposal's bills names it, whether MAPLE has a copy or
    // not: its page is then by the first it does have.
    const others = await numbersWith(court, asked)
    const known = await readHistories(court, [...others])
    const instead = others.find(id => known.has(id))
    return instead ? { moved: proposalHref(court, instead) } : null
  }
  const first = versionsOf(bills, [])
  const own = first.numbersOf(asked).filter(id => bills.has(id))
  const [lead] = own
  const insideKey = insideKeyOf(omnibusOf(court), own)
  if (insideKey !== at && (insideKey || lead !== asked))
    return { moved: proposalHref(court, insideKey ?? lead) }
  if (!at && lead !== asked) return { moved: proposalHref(court, lead) }

  const before = first.billsBefore(own)
  const after = first.billsAfter(own).filter(id => bills.has(id))
  const line = [...own, ...before]
  const next = own.flatMap(id => first.movesFrom(id).map(({ to }) => to))

  const [docs, found] = await Promise.all([
    Promise.all(
      Array.from(new Set([...line.slice(0, READ_WHOLE), ...next])).map(
        async id => [id, await getBill(court, id)] as const
      )
    ).then(read => new Map(read)),
    listHearingsWith(court, line).catch(() => null)
  ])
  const document = docs.get(asked)
  if (document && !(await hasProposal({ ...document, court, id: asked })))
    return { moved: maple.bill({ court, id: asked }) }

  const heardAt = (found ?? []).filter(hearing => hearing.court === court)
  const now = Date.now()
  const versions = versionsOf(bills, heardAt, now)
  const proposal = toProposal(versions, bills, lead, heardAt, now)
  const titleOf = (id: string) => bills.get(id)?.title ?? ""

  const view = (id: string): ProposalBill => ({
    ...billView({ id, court, title: titleOf(id) }, docs.get(id)),
    ...billFate(versions, bills, id, now),
    latest: versions.statusOf(id).latest
  })
  const ranked = [
    proposal.billId,
    ...own.filter(id => id !== proposal.billId)
  ].map(view)

  const movesIn = own.flatMap(id => versions.movesInto(id))
  const movesOut = own.flatMap(id => versions.movesFrom(id))
  const standsAt = (id: string) => ({
    proposal: refOf(versions, bills, id),
    fate: billFate(versions, bills, id, now)
  })

  const eventsOf = async (hearing: TourHearing): Promise<ProposalHearing> => {
    const doc = (await loadDoc(`events/hearing-${hearing.id}`).catch(
      () => undefined
    )) as HearingDoc | undefined
    return {
      id: `hearing-${hearing.id}`,
      eventId: hearing.id,
      startsAt: hearing.startsAt,
      committeeName: hearing.committee,
      transcripts: doc ? transcriptsOf(doc) : [],
      bills: line.filter(id => hearing.billIds.includes(id)),
      held: hearing.startsAt < now
    }
  }

  const recommended = line.map(id => ({
    id,
    recommendations: (
      docs.get(id)?.content as
        | { CommitteeRecommendations?: CommitteeRecommendation[] }
        | undefined
    )?.CommitteeRecommendations
  }))
  const everything = [...line, ...after]
  const owner = ownerOf(
    heardAt,
    line.map(id => bills.get(id))
  )
  const places = await placesOfProposal(court, owner, proposal, id =>
    bills.get(id)
  )
  const parts = await readParts(places, owner)
  const sent =
    heardAt.length > 0 ? null : sentTo(line.flatMap(id => bills.get(id) ?? []))
  const committeeCode =
    line
      .map(id => bills.get(id)?.committee)
      .find(code => issueOfCommittee(code)) ?? null
  const coded = codesIn(recommended)
  const [
    filed,
    conference,
    names,
    hearings,
    inCarriers,
    saved,
    differences,
    laws,
    neighbors
  ] = await Promise.all([
    listTestimony(
      court,
      own.filter(id => (bills.get(id)?.testimony ?? 0) > 0)
    ).catch(() => null),
    conferenceOn(court, everything),
    namesFor(court, {
      ...coded,
      committees: Array.from(
        new Set([
          ...coded.committees,
          ...(sent && committeeCode ? [committeeCode] : [])
        ])
      )
    }),
    Promise.all(heardAt.map(eventsOf)),
    loadInCarriers(court, own),
    savedProposals(court),
    readDifferences(court, own),
    // By the bill it goes by now, and then the others.
    lawsOfBills(
      court,
      ranked.map(({ id }) => id)
    ),
    Promise.all(
      parts
        .filter(({ id }) => id && id !== MANY_SUBJECTS)
        .map(async part => ({
          part,
          proposals: await readNeighbors(
            court,
            part,
            everything,
            NEIGHBORS
          ).catch(() => [])
        }))
    )
  ])

  // This session's are saved with the code, and a later one's on its bills.
  const toldApart = [
    ...saved.apart,
    ...own.flatMap(id =>
      (bills.get(id)?.apart ?? []).map(({ bill, ...told }) => ({
        ...told,
        bills: [id, bill] as const
      }))
    )
  ]

  // In the order the record leads: what came before, its own, what came after.
  // A new draft has a higher number than any bill it replaced.
  const inOrder = [
    ...[...before].sort((a, b) => Number(a.slice(1)) - Number(b.slice(1))),
    ...[...own].sort(byNumber),
    ...after
  ]
  const dated = inOrder.map(id => {
    const history = historyOf(bills.get(id))
    return { id, history, petition: petitionOf(bills.get(id)) !== null }
  })
  const chart = lineageChartOf(
    dated,
    inOrder.flatMap(id => versions.movesFrom(id))
  )

  const compared = (from: string, to: string, same: boolean): TextPair[] => {
    const [one, other] = [textOf(docs.get(from)), textOf(docs.get(to))]
    if (!one || !other) return []
    const { counts, words } = compareTexts(one, other)
    return [{ from, to, same, counts, words }]
  }
  const texts = [
    ...own
      .filter(id => id !== lead)
      .slice(0, COMPARED)
      .flatMap(id => compared(lead, id, true)),
    // What changed as it went into one bill or another, or came from one.
    ...[...movesIn, ...movesOut].flatMap(({ from, to }) =>
      compared(from, to, false)
    )
  ]

  const amountIn = ({ from, to, how }: Move): AmountIn => {
    const [one, other] = [textOf(docs.get(from)), textOf(docs.get(to))]
    if (how !== "replaced" || !one || !other) return null
    const { found, of } = howMuch(one, other)
    return of > 0 ? { found: found.length, of } : null
  }

  const summaryOf = (id: string) => {
    const text = docs.get(id)?.summary?.trim()
    return text ? { billId: id, text } : null
  }
  const only = new Set(movesIn.map(({ from }) => versions.leadOf(from)))
  const synthesis = heardAt
    .flatMap(({ id: eventId }) =>
      line.map(bill => ({
        eventId,
        record: synthesisFor(court, eventId, bill)
      }))
    )
    .find(({ record }) => record !== null)

  return {
    court,
    id: lead,
    insideKey,
    title: proposal.title,
    bills: ranked,
    now: standsAt(versions.furthest(own.map(versions.nowAt))),
    petition: petitionOf(bills.get(proposal.billId), now),
    parts,
    came: movesIn.map(move => {
      const from = versions.leadOf(move.from)
      const { testimony } = proposalBills(versions, bills, from)
      return {
        bill: move.from,
        to: move.to,
        proposal: refOf(versions, bills, move.from),
        line: lineOf(move),
        testimony,
        amount: amountIn(move)
      }
    }),
    went: movesOut.map(move => ({
      bill: move.from,
      to: move.to,
      proposal: bills.has(move.to) ? refOf(versions, bills, move.to) : null,
      line: lineOf(move),
      within: own.includes(move.to),
      others: versions
        .movesInto(move.to)
        .filter(
          ({ from, how, drafted }) =>
            !own.includes(from) &&
            (how === "attached" ? move.how === how : drafted && move.drafted)
        ).length,
      now: bills.has(move.to) ? standsAt(versions.nowAt(move.to)) : null,
      amount: own.includes(move.to) ? null : amountIn(move)
    })),
    corrections: correctionsOn(own, bills),
    numbers: versions.followedWith(lead),
    joined: versions.joinedIn(lead),
    omnibus: isOmnibus(parts),
    inside: carrierOf(court, own),
    inCarriers,
    differences,
    apart: toldApart.flatMap(({ bills: pair, by, checked, who, why }) => {
      const other = pair.find(id => !own.includes(id))
      return other && pair.some(id => own.includes(id))
        ? [{ bill: other, by, checked, who, why }]
        : []
    }),
    labels: labelsOf(
      proposal.homeRule,
      places.some(({ part }) => part === ONE_PERSON)
    ),
    record: {
      hearings: heardAt.flatMap(hearing => {
        const told = recordHearing(hearing)
        return told && hearing.committee
          ? [{ id: hearing.id, ...told, committee: hearing.committee }]
          : []
      }),
      // A bill's history shortens the committee's name.
      sentTo: sent && {
        ...sent,
        committee:
          [names.committee(committeeCode ?? "")].find(
            full => full && committeeInText(full) === sent.committee
          ) ?? sent.committee
      },
      committeeCode,
      bills: ranked.map(({ id }) => ({
        id,
        sponsor: sponsorOf(docs.get(id)?.content)?.Name?.trim() || null
      })),
      chosen: chosenIn(court, line)
    },
    summary:
      ranked.map(({ id }) => summaryOf(id)).find(Boolean) ??
      // What it was before, where that was one thing.
      (only.size === 1
        ? movesIn.map(({ from }) => summaryOf(from)).find(Boolean)
        : null) ??
      null,
    journey: journeyOf(
      dated,
      heardAt
        .filter(({ startsAt }) => startsAt < now)
        .map(({ id, startsAt, billIds }) => ({
          id,
          date: dayOf(startsAt),
          heard: inOrder.filter(bill => billIds.includes(bill))
        }))
    ),
    chart,
    hearings,
    hearingsListed: found !== null,
    votes: votesOf(
      court,
      line.map(id => ({ id, history: docs.get(id)?.history ?? [] }))
    ),
    // Of what came before, the votes: where each bill went is said above.
    reports: reportsOf(recommended, names).filter(
      ({ bill, votes }) => own.includes(bill) || votes.length > 0
    ),
    synthesis: synthesis?.record
      ? { record: synthesis.record, eventId: synthesis.eventId }
      : null,
    texts,
    conference,
    testimony: rollUp(filed ?? []),
    testimonyListed: filed !== null,
    laws,
    neighbors
  }
}
