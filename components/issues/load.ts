import { conferenceName } from "../../functions/src/shared"
import { isShown } from "../conference/types"
import { Bill, getBill } from "../db/bills"
import { loadDoc } from "../db/common"
import { getConference } from "../db/conferences"
import { flags } from "../featureFlags"
import {
  Agenda,
  AgendaBill,
  agendaBills,
  groupByTitle,
  hearingTopic
} from "./grouping"
import { findIssue } from "./issues"
import { progressRank, readAction } from "./outcome"
import type {
  BillGroup,
  IssueBill,
  IssueConference,
  IssueHearing,
  IssuePageProps,
  SubIssueConfig,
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
  const last = bill?.history?.[bill.history.length - 1]
  return {
    ...entry,
    counts: bill
      ? {
          total: bill.testimonyCount ?? 0,
          endorse: bill.endorseCount ?? 0,
          neutral: bill.neutralCount ?? 0,
          oppose: bill.opposeCount ?? 0
        }
      : null,
    latestAction: last
      ? { date: last.Date ?? null, branch: last.Branch, action: last.Action }
      : null,
    ...(last ? readAction(last.Action) : { outcome: null, continuedIn: null })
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

async function loadSubIssue(
  court: number,
  config: SubIssueConfig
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
    hearing,
    groups: groupByTitle(bills).sort(byActivity),
    billCount: bills.length,
    testimonyCount: bills.reduce((n, b) => n + (b.counts?.total ?? 0), 0),
    conferences
  }
}

/**
 * Everything an issue's page renders, resolved server-side: the issue as
 * written (issues.ts) and, for each sub-issue, its hearing and topic, the
 * bills on the hearing's agenda with their testimony counts, and any
 * conference linked to it. Null where there is no such issue.
 */
export async function loadIssuePage(
  court: number,
  id: string
): Promise<IssuePageProps | null> {
  const issue = findIssue(court, id)
  if (!issue) return null
  return {
    issue: {
      id: issue.id,
      court: issue.court,
      name: issue.name,
      description: issue.description
    },
    subIssues: await Promise.all(
      issue.subIssues.map(s => loadSubIssue(court, s))
    )
  }
}
