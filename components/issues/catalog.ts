import type { TopicKey } from "components/homepage/TopicChips"
import { TOPIC_KEYS } from "components/homepage/topicSubtopics"
import {
  PRIOR_COURT,
  subIssueOf,
  usesSubIssues
} from "../../functions/src/shared"
import { maple } from "../links"
import { hearingLabel, PAGE, query } from "../getStarted/hearings"
import { isIssue, Issue, IssueKey, issueOf, ISSUES } from "../getStarted/issues"
import { readInCommittee, readWithLater } from "./histories"
import { Progress, progressReader } from "./progress"
import { listProposals, Proposal } from "./proposals"
import {
  placeProposals,
  subIssueMenu,
  SubIssueMenuRead,
  subIssuesUnder
} from "./subIssues"
import {
  foldLetters,
  LetterSent,
  listTestimony,
  rollUp,
  sendersOf,
  TestimonyView
} from "./testimony"
import { laterNumbers, lineageRefs, ThreadBill } from "./threads"

/**
 * The catalog: every committee hearing of a session that had bills on its
 * agenda, placed under the issues of the guided sign-up (getStarted/issues.ts)
 * and those under the homepage's six topics.
 *
 * It is the same borrowing as the tour's. An issue is what one committee (or
 * two) works on, and an issue's sub-issues are that committee's hearings,
 * each under the committee's own name for it. Which committee is which issue
 * is written by hand there; which hearings exist, what they are called and
 * what they heard is read from the hearings search index.
 *
 * Beside the bills heard, the catalog counts the bill numbers they moved to:
 * the redrafts, substitutes and other numbers the heard bills' histories lead
 * to (threads.ts). Those never had a hearing of their own, so nothing else
 * places them.
 */

/** A hearing as the catalog lists it. */
export type CatalogHearing = {
  /** The Legislature's number for the hearing. */
  id: number
  /** In milliseconds. */
  startsAt: number
  committee: string | null
  committeeCode: string | null
  /** The committee's name for what the hearing covered; "" where it gave
   * none. */
  label: string
  billCount: number
}

export type CatalogIssue = {
  key: IssueKey
  topic: TopicKey
  /** Its hearings, the earliest first. */
  hearings: CatalogHearing[]
  /** The bills its hearings heard, each counted once. */
  billCount: number
  /** The bill numbers those bills moved to that its hearings did not hear;
   * null where the bills' histories could not be read. */
  laterCount: number | null
  /** How far its bills got (progress.ts); null where the histories could
   * not be read. */
  progress: Progress | null
}

export type Catalog = {
  court: number
  /** The topics in the order the tour lists them, each with its issues and
   * the bills their hearings heard, each counted once. */
  topics: { key: TopicKey; issues: CatalogIssue[]; billCount: number }[]
  /** Hearings with bills that no issue holds. */
  unplaced: CatalogHearing[]
  /** Every hearing with bills, the unplaced among them. */
  hearingCount: number
  /** The hearings an issue holds, each counted once: the sub-issues. A
   * hearing under two issues is one sub-issue, and an unplaced hearing is
   * none. */
  subIssueCount: number
  billCount: number
  /** The bill numbers the heard bills moved to that no hearing here heard;
   * null where the bills' histories could not be read. */
  laterCount: number | null
  /** How far the bills heard got; null where the histories could not be
   * read. */
  progress: Progress | null
}

/** A hearing with the ids of the bills on its agenda, as the search index
 * has it. */
export type IndexedHearing = Omit<CatalogHearing, "billCount"> & {
  billIds: string[]
}

/** A hearing as the hearings search index stores it. */
export type HearingRecord = {
  eventId: number
  startsAt: number
  committeeCode?: string
  committeeName?: string
  description?: string
  agendaTopics?: string[]
  billNumbers?: string[]
}

const FIELDS =
  "eventId,startsAt,committeeCode,committeeName,description,agendaTopics,billNumbers"

/** More pages than a session has hearings for; a guard, not a limit. */
const MAX_PAGES = 20

export const toIndexed = (record: HearingRecord): IndexedHearing => ({
  id: record.eventId,
  startsAt: record.startsAt,
  committee: record.committeeName?.trim() || null,
  committeeCode: record.committeeCode ?? null,
  label: hearingLabel(record.agendaTopics ?? [], record.description),
  billIds: Array.from(new Set(record.billNumbers ?? []))
})

/** The issue whose committee has a bill now; null where none of theirs does. */
export const issueOfCommittee = (code: string | null | undefined) =>
  (code &&
    ISSUES.find(issue => (issue.committees as readonly string[]).includes(code))
      ?.key) ||
  null

/** Whether an issue holds a hearing: its own committee held it, or the
 * issue lists it among the hearings other committees held on it. */
export const issueHolds = (
  issue: Issue,
  hearing: { id: number; committeeCode: string | null }
) =>
  (hearing.committeeCode !== null &&
    issue.committees.includes(hearing.committeeCode)) ||
  (issue.also ?? []).includes(hearing.id)

const listed = ({ billIds, ...hearing }: IndexedHearing): CatalogHearing => ({
  ...hearing,
  billCount: billIds.length
})

const heardAt = (hearings: IndexedHearing[]) =>
  Array.from(new Set(hearings.flatMap(h => h.billIds)))

const countBills = (hearings: IndexedHearing[]) => heardAt(hearings).length

const countLater = (
  hearings: IndexedHearing[],
  bills: Map<string, ThreadBill> | undefined
) => (bills ? laterNumbers(heardAt(hearings), bills).length : null)

/**
 * Hearings placed under the issues. A hearing an issue lists from another
 * committee is under both that issue and its own committee's; a hearing no
 * issue holds is unplaced. Hearings with no bills are left out.
 *
 * `bills` holds the heard bills' histories and those of the bills they lead
 * to (histories.ts); without it the later bill numbers are not counted.
 */
export function placeHearings(
  court: number,
  hearings: IndexedHearing[],
  bills?: Map<string, ThreadBill>
): Catalog {
  const withBills = hearings
    .filter(h => h.billIds.length > 0)
    .sort((a, b) => a.startsAt - b.startsAt || a.id - b.id)
  const progress = bills ? progressReader(bills) : null
  const issues = ISSUES.map((issue): CatalogIssue => {
    const held = withBills.filter(h => issueHolds(issue, h))
    return {
      key: issue.key,
      topic: issue.topic,
      hearings: held.map(listed),
      billCount: countBills(held),
      laterCount: countLater(held, bills),
      progress: progress ? progress(heardAt(held)) : null
    }
  })
  // The six topics in the home page's order, so the two pages agree.
  const topics = TOPIC_KEYS.filter(key => ISSUES.some(i => i.topic === key))
  const unplaced = withBills.filter(
    h => !ISSUES.some(issue => issueHolds(issue, h))
  )
  return {
    court,
    topics: topics.map(key => ({
      key,
      issues: issues.filter(i => i.topic === key),
      billCount: countBills(
        withBills.filter(h =>
          ISSUES.some(issue => issue.topic === key && issueHolds(issue, h))
        )
      )
    })),
    unplaced: unplaced.map(listed),
    hearingCount: withBills.length,
    subIssueCount: withBills.length - unplaced.length,
    billCount: countBills(withBills),
    laterCount: countLater(withBills, bills),
    progress: progress ? progress(heardAt(withBills)) : null
  }
}

/** Every hearing of a session in the search index, a page at a time. */
export async function listCourtHearings(
  court: number
): Promise<IndexedHearing[]> {
  const hearings: IndexedHearing[] = []
  for (let page = 1; page <= MAX_PAGES; page++) {
    const [result] = await query<HearingRecord>([
      {
        collection: "hearings",
        q: "*",
        filter_by: `court:=${court}`,
        sort_by: "startsAt:asc",
        per_page: PAGE,
        page,
        include_fields: FIELDS
      }
    ])
    const hits = result.hits ?? []
    hearings.push(...hits.map(hit => toIndexed(hit.document)))
    if (hits.length < PAGE || hearings.length >= result.found) break
  }
  return hearings
}

/** The histories of the hearings' bills and of the bills those lead to;
 * nothing where they could not be read, so the catalog still lists what the
 * search index has. */
export const historiesFor = (court: number, hearings: IndexedHearing[]) =>
  readWithLater(court, heardAt(hearings)).catch(() => undefined)

/** The catalog. Counting how far the bills got takes every heard bill's
 * history; a page that shows no counts can leave that out. */
export async function loadCatalog(
  court: number,
  { counts = true }: { counts?: boolean } = {}
): Promise<Catalog> {
  const hearings = await listCourtHearings(court)
  return placeHearings(
    court,
    hearings,
    counts ? await historiesFor(court, hearings) : undefined
  )
}

/** One issue of the catalog; null where the key is no issue's. Only its own
 * hearings' bills are read. */
export async function loadCatalogIssue(
  court: number,
  key: string
): Promise<CatalogIssue | null> {
  if (!isIssue(key)) return null
  const issue = issueOf(key)
  const held = (await listCourtHearings(court)).filter(h =>
    issueHolds(issue, h)
  )
  return (
    placeHearings(court, held, await historiesFor(court, held))
      .topics.flatMap(t => t.issues)
      .find(i => i.key === key) ?? null
  )
}

/** The testimony on MAPLE across an issue's proposals: how much there is, and
 * the latest of it. */
export type IssueVoices = {
  /** Each text counted once for each author, however many of a proposal's
   * bills it was filed on. */
  count: number
  /** The proposals with any, the most lately testified on first. */
  latest: {
    proposal: Proposal
    count: number
    entry: TestimonyView
    /** Who sent the entry's text, where it is a form letter. */
    sent: LetterSent | null
  }[]
  /** The form letters among it all; null where there is none. */
  letters: (Omit<LetterSent, "entries"> & { count: number }) | null
}

/** An issue of the catalog as its own page shows it. */
export type IssueOutlineRead = {
  issue: CatalogIssue
  /** The proposals its hearings heard and those its committees have still to
   * hear (proposals.ts); null where the bills' histories could not be read. */
  proposals: Proposal[] | null
  /** Null where no proposal has testimony, or it could not be read. */
  voices: IssueVoices | null
  /** Its sub-issues; null in a session whose sub-issues are its hearings. */
  subIssues: SubIssueMenuRead | null
}

/** The testimony on some proposals, by proposal. */
export async function readVoices(
  court: number,
  proposals: Proposal[]
): Promise<IssueVoices | null> {
  const spoken = proposals.filter(p => p.testimony > 0)
  if (spoken.length === 0) return null
  const filed = await listTestimony(
    court,
    spoken.flatMap(p => p.numbers)
  ).catch(() => [])
  const latest = spoken
    .flatMap(proposal => {
      const entries = rollUp(
        filed.filter(t => proposal.numbers.includes(t.billId))
      )
      return entries.length > 0
        ? [{ proposal, count: entries.length, ...foldLetters(entries)[0] }]
        : []
    })
    .sort((a, b) => b.entry.publishedAt - a.entry.publishedAt)
  if (latest.length === 0) return null
  const all = rollUp(filed)
  const sent = sendersOf(all)
  return {
    count: latest.reduce((n, v) => n + v.count, 0),
    latest,
    letters: sent && {
      count: new Set(all.flatMap(e => (e.letter ? [e.letter.id] : []))).size,
      sentBy: sent.sentBy,
      atLeast: sent.atLeast
    }
  }
}

/** An issue with its proposals: those its hearings heard, and those its
 * committees have and no hearing has heard. */
async function readIssue(court: number, key: IssueKey) {
  const [hearings, inCommittee] = await Promise.all([
    listCourtHearings(court),
    // An issue whose waiting bills can't be read still lists what was heard.
    readInCommittee(court, issueOf(key).committees).catch(
      () => new Map<string, ThreadBill>()
    )
  ])
  const held = hearings.filter(
    h => h.billIds.length > 0 && issueHolds(issueOf(key), h)
  )
  // A committee can have a bill another committee heard first and sent on, or
  // a redraft of one. Those are the other issue's.
  const here = new Set(heardAt(held))
  const elsewhere = new Set(heardAt(hearings).filter(id => !here.has(id)))
  for (const [id, bill] of inCommittee)
    if (
      elsewhere.has(id) ||
      bill.actions.flatMap(lineageRefs).some(ref => elsewhere.has(ref))
    )
      inCommittee.delete(id)
  const bills = await readWithLater(court, heardAt(held), inCommittee).catch(
    () => undefined
  )
  const issue = placeHearings(court, held, bills)
    .topics.flatMap(t => t.issues)
    .find(i => i.key === key)!
  const proposals = bills
    ? listProposals(held, bills, { inCommittee: [...inCommittee.keys()] })
    : null
  // Sorting that can't be done leaves every proposal in the full list.
  const placed =
    usesSubIssues(court) && proposals && bills
      ? await placeProposals(
          court,
          key,
          proposals,
          bills,
          listCourtHearings
        ).catch(() => new Map<string, number>())
      : new Map<string, number>()
  return { issue, proposals, placed }
}

/** An issue's page. Null where the key is no issue's. */
export async function loadIssueOutline(
  court: number,
  key: string
): Promise<IssueOutlineRead | null> {
  if (!isIssue(key)) return null
  const { issue, proposals, placed } = await readIssue(court, key)
  return {
    issue,
    proposals,
    voices: proposals ? await readVoices(court, proposals) : null,
    subIssues: usesSubIssues(court)
      ? subIssueMenu(key, proposals ?? [], placed)
      : null
  }
}

/** A sub-issue's page, in a session whose sub-issues are a standing list. */
export type SubIssuePageProps = {
  court: number
  issueKey: IssueKey
  id: number
  name: string
  /** Null where the bills could not be read. */
  proposals: Proposal[] | null
  voices: IssueVoices | null
  menu: SubIssueMenuRead
  /** The hearings its proposals have been heard at, the earliest first. */
  hearings: CatalogHearing[]
  /** The hearings of last session it was drawn from: what came before. */
  before: { court: number; hearings: CatalogHearing[] }
}

/** Null where the issue has no sub-issue of that number. */
export async function loadSubIssuePage(
  court: number,
  key: string,
  id: number
): Promise<SubIssuePageProps | null> {
  if (!usesSubIssues(court) || !isIssue(key)) return null
  const subIssue = subIssuesUnder(key).find(s => s.id === id)
  if (!subIssue) return null
  const [{ issue, proposals, placed }, prior] = await Promise.all([
    readIssue(court, key),
    listCourtHearings(PRIOR_COURT).catch(() => [])
  ])
  const own = proposals?.filter(p => placed.get(p.billId) === id) ?? null
  const heard = new Set(own?.flatMap(p => p.hearings))
  return {
    court,
    issueKey: key,
    id,
    name: subIssue.name,
    proposals: own,
    voices: own ? await readVoices(court, own) : null,
    menu: subIssueMenu(key, proposals ?? [], placed),
    hearings: issue.hearings.filter(h => heard.has(h.id)),
    before: {
      court: PRIOR_COURT,
      hearings: prior
        .filter(h => h.billIds.length > 0 && subIssue.from.includes(h.id))
        .sort((a, b) => a.startsAt - b.startsAt)
        .map(listed)
    }
  }
}

/**
 * Where an address under an issue that is no page of its own should lead, in
 * a session whose sub-issues are a standing list: a sub-issue asked for under
 * another issue, or by another of the hearings it was drawn from, to its one
 * page; one MAPLE has closed, to its issue. Null for no issue of ours.
 */
export function subIssueMoved(court: number, key: string, id: number) {
  if (!usesSubIssues(court)) return null
  const found = subIssueOf(id)
  if (found) return `/issues/${court}/${found.issue}/${found.id}`
  return isIssue(key) ? issueHref(court, key) : null
}

/** The hearings with bills under an issue, for the menu beside its pages;
 * none where they could not be read, so a page is shown without its menu. */
export async function listIssueMenu(
  court: number,
  key: string
): Promise<CatalogHearing[]> {
  if (!isIssue(key)) return []
  const hearings = await listCourtHearings(court).catch(() => [])
  return hearings
    .filter(h => h.billIds.length > 0 && issueHolds(issueOf(key), h))
    .sort((a, b) => a.startsAt - b.startsAt || a.id - b.id)
    .map(listed)
}

export const issueHref = (court: number, key: string) =>
  `/issues/${court}/${key}`

export const hearingHref = (court: number, key: string, hearingId: number) =>
  `/issues/${court}/${key}/${hearingId}`

/** A thread's page: under its hearing, by the first of its bills heard. */
export const threadHref = (
  court: number,
  key: string,
  hearingId: number,
  billId: string
) => `${hearingHref(court, key, hearingId)}/${billId}`

/** Where a listed proposal opens: its page or, until a committee has heard
 * it, the page of the bill that carries it. */
export const proposalHref = (
  court: number,
  key: string,
  proposal: Pick<Proposal, "id" | "hearingId" | "billId">
) =>
  proposal.hearingId === null
    ? maple.bill({ court, id: proposal.billId })
    : threadHref(court, key, proposal.hearingId, proposal.id)

/** The comparison of two of a thread's bill texts. */
export const compareHref = (
  court: number,
  key: string,
  hearingId: number,
  thread: string,
  from: string,
  to: string
) =>
  `${threadHref(court, key, hearingId, thread)}/compare?from=${from}&to=${to}`
