import type { TopicKey } from "components/homepage/TopicChips"
import { hearingLabel, PAGE, query } from "../getStarted/hearings"
import { isIssue, Issue, IssueKey, issueOf, ISSUES } from "../getStarted/issues"
import { readWithLater } from "./histories"
import { Progress, progressReader } from "./progress"
import { laterNumbers, ThreadBill } from "./threads"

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
  hearingCount: number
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

type HearingRecord = {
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

const toIndexed = (record: HearingRecord): IndexedHearing => ({
  id: record.eventId,
  startsAt: record.startsAt,
  committee: record.committeeName?.trim() || null,
  committeeCode: record.committeeCode ?? null,
  label: hearingLabel(record.agendaTopics ?? [], record.description),
  billIds: Array.from(new Set(record.billNumbers ?? []))
})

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
  const topics = Array.from(new Set(ISSUES.map(i => i.topic)))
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
    unplaced: withBills
      .filter(h => !ISSUES.some(issue => issueHolds(issue, h)))
      .map(listed),
    hearingCount: withBills.length,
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
const historiesFor = (court: number, hearings: IndexedHearing[]) =>
  readWithLater(court, heardAt(hearings)).catch(() => undefined)

export async function loadCatalog(court: number): Promise<Catalog> {
  const hearings = await listCourtHearings(court)
  return placeHearings(court, hearings, await historiesFor(court, hearings))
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

export const issueHref = (court: number, key: string) =>
  `/issues/${court}/${key}`

export const hearingHref = (court: number, key: string, hearingId: number) =>
  `/issues/${court}/${key}/${hearingId}`
