import { conferenceName, sponsorOf } from "../../functions/src/shared"
import { isShown } from "../conference/types"
import { Bill, getBill } from "../db/bills"
import { loadDoc } from "../db/common"
import { getConference } from "../db/conferences"
import { flags } from "../featureFlags"
import {
  Agenda,
  AgendaBill,
  agendaBills,
  groupByProposal,
  hearingTopic
} from "./grouping"
import { findIssue } from "./issues"
import { latestEntry, plainAction, progressRank, readAction } from "./outcome"
import type {
  BillGroup,
  ChosenSubIssue,
  HearingSubIssue,
  IssueBill,
  IssueConference,
  IssueHearing,
  IssuePageProps,
  SubIssueView
} from "./types"

/** The parts of a hearing's event document the page reads. */
export type HearingDoc = {
  content?: {
    EventId?: number
    HearingHost?: {
      CommitteeCode?: string | null
      GeneralCourtNumber?: number | null
    } | null
    Name?: string | null
    Description?: string | null
    HearingAgendas?: Agenda[] | null
  }
  startsAt?: { toMillis(): number }
  videos?: { transcriptionId?: string | null }[]
  /** A hearing fetched before it could have several videos has one. */
  videoTranscriptionId?: string
}

/** The hearing's videos that have a transcript, numbered as the hearing's
 * page numbers them. */
export const transcriptsOf = (doc: HearingDoc) =>
  (doc.videos ?? [{ transcriptionId: doc.videoTranscriptionId }]).flatMap(
    (v, i) =>
      v.transcriptionId
        ? [{ video: i + 1, transcriptionId: v.transcriptionId }]
        : []
  )

/** MAPLE's copy of a bill joined to its agenda entry. A bill MAPLE has not
 * fetched keeps its agenda title and has no counts. */
export const billView = (
  entry: AgendaBill,
  bill: Bill | undefined
): IssueBill => {
  const last = latestEntry(bill?.history ?? [])
  const action = last ? plainAction(last.Action) : ""
  return {
    ...entry,
    sponsor:
      (flags().issueNeeds && sponsorOf(bill?.content)?.Name?.trim()) || null,
    counts: bill
      ? {
          total: bill.testimonyCount ?? 0,
          cosigns: bill.cosignCount ?? 0,
          endorse: bill.endorseCount ?? 0,
          neutral: bill.neutralCount ?? 0,
          oppose: bill.opposeCount ?? 0
        }
      : null,
    latestAction: last
      ? { date: last.Date ?? null, branch: last.Branch, action }
      : null,
    ...(last ? readAction(action) : { outcome: null, continuedIn: null })
  }
}

const testimonyIn = (group: BillGroup) =>
  group.bills.reduce((n, b) => n + (b.counts?.total ?? 0), 0)

/** A group is as far along as its furthest bill. */
const rankOf = (group: BillGroup) =>
  Math.min(...group.bills.map(b => progressRank(b.outcome)))

/** Groups people have testified on first, then those that moved; the sort is
 * stable, so groups level on both keep the agenda's order. */
const byActivity = (a: BillGroup, b: BillGroup) =>
  Number(testimonyIn(b) > 0) - Number(testimonyIn(a) > 0) ||
  rankOf(a) - rankOf(b)

/** The conferences a sub-issue names that the site shows. One that is
 * missing is left out rather than failing the page. */
async function loadConferences(
  court: number,
  ids: string[]
): Promise<IssueConference[]> {
  if (!flags().conferences) return []
  const found = await Promise.all(ids.map(id => getConference(court, id)))
  return found.flatMap((c): IssueConference[] =>
    c && isShown(c)
      ? [
          {
            court: c.court,
            id: c.id,
            name: conferenceName(c),
            status: c.status
          }
        ]
      : []
  )
}

/** A sub-issue of bills chosen by hand. A bill MAPLE has no copy of has no
 * title to list it under, so it is left out. */
async function loadChosen(
  court: number,
  config: ChosenSubIssue
): Promise<SubIssueView> {
  const [found, conferences] = await Promise.all([
    Promise.all(config.billIds.map(id => getBill(court, id))),
    loadConferences(court, config.conferenceIds ?? [])
  ])
  const bills = found.flatMap((bill, i): IssueBill[] => {
    const title = bill?.content?.Title?.trim()
    return title
      ? [billView({ id: config.billIds[i], court, title }, bill)]
      : []
  })
  return {
    id: config.id,
    name: config.name,
    chosen: true,
    hearing: null,
    groups: (await groupByProposal(bills)).sort(byActivity),
    billCount: bills.length,
    testimonyCount: bills.reduce((n, b) => n + (b.counts?.total ?? 0), 0),
    conferences
  }
}

async function loadHearing(
  court: number,
  config: HearingSubIssue
): Promise<SubIssueView> {
  const [doc, conferences] = await Promise.all([
    loadDoc(`events/${config.hearingId}`) as Promise<HearingDoc | undefined>,
    loadConferences(court, config.conferenceIds ?? [])
  ])

  const hearing: IssueHearing | null = doc
    ? {
        id: config.hearingId,
        eventId:
          doc.content?.EventId ??
          Number(config.hearingId.replace(/^hearing-/, "")),
        startsAt: doc.startsAt?.toMillis() ?? 0,
        committeeName: doc.content?.Name ?? null,
        transcripts: transcriptsOf(doc)
      }
    : null

  const entries = agendaBills(doc?.content?.HearingAgendas)
  const bills = await Promise.all(
    entries.map(async entry =>
      billView(entry, await getBill(entry.court, entry.id))
    )
  )

  return {
    id: config.id,
    name:
      config.name ??
      hearingTopic(doc?.content?.HearingAgendas, doc?.content?.Description),
    chosen: false,
    hearing,
    groups: (await groupByProposal(bills)).sort(byActivity),
    billCount: bills.length,
    testimonyCount: bills.reduce((n, b) => n + (b.counts?.total ?? 0), 0),
    conferences
  }
}

/**
 * Everything an issue's page renders, resolved server-side: the issue as
 * written (issues.ts) and, for each sub-issue, its bills with their sponsor,
 * testimony counts and latest action, and any conference linked to it. A
 * sub-issue that is a hearing also has the hearing and its topic. Null where
 * there is no such issue.
 */
export async function loadIssuePage(
  court: number,
  id: string
): Promise<IssuePageProps | null> {
  const issue = findIssue(court, id)
  if (!issue) return null
  const parent = issue.partOf ? findIssue(court, issue.partOf) : undefined
  return {
    issue: {
      id: issue.id,
      court: issue.court,
      name: issue.name,
      description: issue.description,
      needs: issue.needs ?? null,
      partOf: parent ? { id: parent.id, name: parent.name } : null
    },
    subIssues: await Promise.all(
      issue.subIssues.map(s =>
        "billIds" in s ? loadChosen(court, s) : loadHearing(court, s)
      )
    )
  }
}
