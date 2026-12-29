import type { TopicKey } from "components/homepage/TopicChips"
import { TOPIC_KEYS } from "components/homepage/topicSubtopics"
import {
  coversOf,
  goesBySubIssues,
  issueHolds,
  chosenFor,
  issueOfCommittee,
  MANY_SUBJECTS,
  showsRecord,
  SUB_ISSUES,
  subIssueOf,
  subIssuesOf
} from "../../functions/src/shared"
import { maple } from "../links"
import { getHearing, hearingLabel, PAGE, query } from "../getStarted/hearings"
import { isIssue, Issue, IssueKey, issueOf, ISSUES } from "../getStarted/issues"
import { hearingHref, issueHref, moneyHref, PartId, partHref } from "./address"
import { BiggerList, listBigger } from "./biggerMatches"
import { readInCommittee, readFiledAs, readWithLater } from "./histories"
import { Progress, progressReader } from "./progress"
import { listProposals, Proposal } from "./proposals"
import { RecordHearings, withPlaces, withRecord } from "./record"
import { Homes, readHomes } from "./sortedInto"
import { sortProposals, subIssueMenu, SubIssueMenuRead } from "./subIssues"
import {
  foldLetters,
  LetterSent,
  listTestimony,
  rollUp,
  sendersOf,
  TestimonyView
} from "./testimony"
import { laterNumbers, lineageRefs, ThreadBill } from "./threads"

// Which issue holds a hearing or a committee's bills is read in
// functions/src/shared/issues.ts, where the server places bills by it too.
export { issueHolds, issueOfCommittee }
export {
  compareHref,
  hearingHref,
  issueHref,
  moneyHref,
  partHref,
  proposalHref,
  threadHref
} from "./address"

/**
 * The catalog: every committee hearing of a session that had bills on its
 * agenda, placed under the issues of the guided sign-up (getStarted/issues.ts)
 * and those under the homepage's six topics.
 *
 * It is the same borrowing as the tour's. An issue is what one committee (or
 * two) works on, and its parts are that committee's hearings, each under the
 * committee's own name for it, until its bills are sorted into sub-issues
 * (subIssues.ts). Which committee is which issue is written by hand there;
 * which hearings exist, what they are called and what they heard is read from
 * the hearings search index.
 *
 * The committee a bill was sent to sets its issue, and the bill stays there.
 * MAPLE sorts each bill into a sub-issue as well (sortedInto.ts), and where
 * that is another issue's, that issue has the bill too, whichever committee
 * heard it. The committee's issue marks it as mainly about the other.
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
  /** Its hearings, the earliest first. Those of an issue that goes by
   * sub-issues include any where another committee heard bills of its own,
   * with those bills counted alone. */
  hearings: CatalogHearing[]
  /** The bills its hearings heard and those sorted under it that another
   * committee's did, each counted once. */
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
  /** The parts the issues have between them: the sub-issues of those that go
   * by them, and the hearings of the rest, each counted once though two
   * issues hold it. */
  partCount: number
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

/** The hearings an issue has bills from: those it holds, with all they heard,
 * and those of other committees that heard bills sorted under it, or that
 * MAPLE chose to list under it as well (`chosen`), with those bills alone. */
export const hearingsOn = (
  issue: Issue,
  hearings: IndexedHearing[],
  homes: Homes,
  chosen: readonly string[] = []
): IndexedHearing[] =>
  hearings.flatMap(hearing => {
    if (issueHolds(issue, hearing)) return [hearing]
    const billIds = hearing.billIds.filter(
      id => homes.get(id) === issue.key || chosen.includes(id)
    )
    return billIds.length > 0 ? [{ ...hearing, billIds }] : []
  })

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
  bills?: Map<string, ThreadBill>,
  homes: Homes = new Map()
): Catalog {
  const withBills = hearings
    .filter(h => h.billIds.length > 0)
    .sort((a, b) => a.startsAt - b.startsAt || a.id - b.id)
  const progress = bills ? progressReader(bills) : null
  const heldBy = new Map<IssueKey, IndexedHearing[]>(
    ISSUES.map(issue => [
      issue.key,
      hearingsOn(issue, withBills, homes, chosenFor(court, issue.key))
    ])
  )
  const issues = ISSUES.map((issue): CatalogIssue => {
    const held = heldBy.get(issue.key)!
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
    h =>
      !ISSUES.some(issue => issueHolds(issue, h)) &&
      h.billIds.some(id => !homes.has(id))
  )
  return {
    court,
    topics: topics.map(key => ({
      key,
      issues: issues.filter(i => i.topic === key),
      billCount: countBills(
        ISSUES.filter(issue => issue.topic === key).flatMap(
          issue => heldBy.get(issue.key)!
        )
      )
    })),
    unplaced: unplaced.map(listed),
    hearingCount: withBills.length,
    partCount: goesBySubIssues(court)
      ? SUB_ISSUES.length
      : withBills.filter(h => ISSUES.some(i => issueHolds(i, h))).length,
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
  const [hearings, homes] = await Promise.all([
    listCourtHearings(court),
    readHomes(court)
  ])
  return placeHearings(
    court,
    hearings,
    counts ? await historiesFor(court, hearings) : undefined,
    homes
  )
}

/** One issue of the catalog; null where the key is no issue's. Only its own
 * hearings' bills are read. */
export async function loadCatalogIssue(
  court: number,
  key: string
): Promise<CatalogIssue | null> {
  if (!isIssue(key)) return null
  const [hearings, homes] = await Promise.all([
    listCourtHearings(court),
    readHomes(court)
  ])
  const held = hearingsOn(issueOf(key), hearings, homes, chosenFor(court, key))
  return (
    placeHearings(court, held, await historiesFor(court, held), homes)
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
  /** Its sub-issues; null where the issue goes by its hearings. */
  subIssues: SubIssueMenuRead | null
  /** The hearings its proposals were at, for the record beside each
   * (record.ts); null in an issue whose pages don't show it. */
  record: RecordHearings | null
  /** Its proposals that are in a bigger bill (biggerMatches.ts). */
  bigger?: BiggerList[]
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

/**
 * An issue with its proposals: those its hearings heard, those its committees
 * have and no hearing has heard, and those of other committees that are
 * sorted under it. One of its committees' that is sorted under another issue
 * is listed too, with where it is (`under`).
 *
 * `asked` is a bill known to be sorted here that the lists may not find.
 */
export async function readIssue(court: number, key: IssueKey, asked?: string) {
  const [hearings, inCommittee, sorted] = await Promise.all([
    listCourtHearings(court),
    // An issue whose waiting bills can't be read still lists what was heard.
    readInCommittee(court, issueOf(key).committees).catch(
      () => new Map<string, ThreadBill>()
    ),
    readHomes(court)
  ])
  const homes: Homes = asked ? new Map([...sorted, [asked, key]]) : sorted
  const held = hearingsOn(
    issueOf(key),
    hearings.filter(h => h.billIds.length > 0),
    homes,
    chosenFor(court, key)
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
  // Sorted here, and not heard yet or known by a later number.
  const waiting = [
    ...[...homes].flatMap(([id, home]) => (home === key ? [id] : [])),
    ...chosenFor(court, key).filter(id => !elsewhere.has(id))
  ].filter(id => !here.has(id) && !inCommittee.has(id))
  const read = await readWithLater(
    court,
    [...here, ...waiting],
    inCommittee
  ).catch(() => undefined)
  // A bill sorted under another issue is listed here for its hearing. Its
  // companion can have been heard at that issue's.
  const titled = read
    ? await readFiledAs(
        court,
        [...here].flatMap(id =>
          homes.get(id) !== undefined && homes.get(id) !== key
            ? read.get(id)?.title || []
            : []
        )
      ).catch(() => new Map<string, ThreadBill>())
    : new Map<string, ThreadBill>()
  const companions = [...titled.keys()].filter(
    id => !read?.has(id) && elsewhere.has(id)
  )
  const bills =
    read && companions.length > 0
      ? await readWithLater(
          court,
          [],
          new Map([
            ...read,
            ...companions.map(id => [id, titled.get(id)!] as const)
          ])
        ).catch(() => read)
      : read
  const issue = placeHearings(court, held, bills, homes)
    .topics.flatMap(t => t.issues)
    .find(i => i.key === key)!
  const listed = bills
    ? listProposals(held, bills, {
        inCommittee: [
          ...inCommittee.keys(),
          ...waiting.filter(id => bills.has(id))
        ],
        elsewhere: companions.filter(id => bills.has(id))
      })
    : null
  if (!goesBySubIssues(court))
    return { issue, proposals: listed, subIssues: null, record: null }
  // Sorting that can't be done leaves every proposal in the full list, and
  // says nothing of which are sorted.
  const placed =
    listed && bills
      ? await sortProposals(
          court,
          key,
          listed,
          id => bills.get(id)?.title ?? ""
        ).catch(() => null)
      : null
  const shown = placed ?? listed
  const told =
    shown && bills && showsRecord(key)
      ? withRecord(shown, hearings, bills)
      : null
  const listedHere =
    placed && withPlaces(court, key, told?.proposals ?? placed, hearings, bills)
  return {
    issue,
    proposals: listedHere ?? told?.proposals ?? shown,
    subIssues: subIssueMenu(key, listedHere),
    record: told?.hearings ?? null
  }
}

/** An issue's page. Null where the key is no issue's. */
export async function loadIssueOutline(
  court: number,
  key: string
): Promise<IssueOutlineRead | null> {
  if (!isIssue(key)) return null
  const { issue, proposals, subIssues, record } = await readIssue(court, key)
  return {
    issue,
    proposals,
    voices: proposals ? await readVoices(court, proposals) : null,
    subIssues,
    record,
    bigger: await listBigger(court, key, proposals)
  }
}

/** The page of a part of an issue that goes by sub-issues: a sub-issue, the
 * bills that fit none, or those not sorted yet. */
export type SubIssuePageProps = {
  court: number
  issueKey: IssueKey
  part: PartId
  /** Null for the last two, whose names are the site's own words. */
  name: string | null
  /** What a sub-issue covers, where that is written. */
  covers: string | null
  /** Null where the bills could not be read. */
  proposals: Proposal[] | null
  voices: IssueVoices | null
  menu: SubIssueMenuRead
  /** The hearings its proposals have been heard at, or will be: the next one
   * first, and those held after it, the latest first. */
  hearings: CatalogHearing[]
  /** The hearings its proposals were at, as an issue's page has them. */
  record: RecordHearings | null
  /** Its proposals that are in a bigger bill, as an issue's page has them. */
  bigger?: BiggerList[]
}

/** Hearings with the next one first: those to come in the order they come,
 * and then those held, the latest first. */
export const nextFirst = <T extends { startsAt: number }>(
  hearings: T[],
  now = Date.now()
): T[] => {
  const byDay = [...hearings].sort((a, b) => a.startsAt - b.startsAt)
  return [
    ...byDay.filter(h => h.startsAt >= now),
    ...byDay.filter(h => h.startsAt < now).reverse()
  ]
}

/** Null where the issue goes by its hearings or has no such part, and for the
 * bills that fit no sub-issue or are not sorted where there are none. */
export async function loadSubIssuePage(
  court: number,
  key: string,
  part: PartId
): Promise<SubIssuePageProps | null> {
  if (!isIssue(key) || !goesBySubIssues(court)) return null
  const subIssue = subIssuesOf(key).find(s => s.id === part)
  if (!subIssue && part) return null
  const { issue, proposals, subIssues, record } = await readIssue(court, key)
  const own =
    proposals?.filter(
      ({ under }) => under?.issue === key && under.part === part
    ) ?? null
  if (!subIssue && !own?.length) return null
  const heard = new Set(own?.flatMap(p => p.hearings))
  const at = new Set(own?.flatMap(p => p.heardBy ?? []))
  return {
    court,
    issueKey: key,
    part,
    name: subIssue?.name ?? null,
    covers: subIssue ? (await coversOf())[subIssue.id] : null,
    proposals: own,
    voices: own ? await readVoices(court, own) : null,
    menu: subIssues!,
    hearings: nextFirst(issue.hearings.filter(h => heard.has(h.id))),
    bigger: await listBigger(court, key, own),
    record:
      record &&
      Object.fromEntries(
        Object.entries(record).filter(([id]) => at.has(Number(id)))
      )
  }
}

/**
 * Where an address under an issue that is no page of its own should lead, so
 * that a link once shared still opens something:
 *
 * - a sub-issue asked for under another issue to its one page;
 * - a hearing asked for under an issue that goes by sub-issues, or that
 *   doesn't hold it, to its page under the issue of the committee that held
 *   it, where that goes by its hearings, and otherwise to MAPLE's own page of
 *   the hearing;
 * - anything else under an issue that goes by sub-issues, such as one MAPLE
 *   has closed, to the issue.
 *
 * Null for any other.
 */
export async function partMoved(
  court: number,
  key: string,
  part: PartId
): Promise<string | null> {
  if (goesBySubIssues(court)) {
    if (part === MANY_SUBJECTS) return moneyHref(court)
    const named = part && subIssueOf(part)
    if (named) return partHref(court, named.issue, named.id)
  }
  if (!isIssue(key)) return null
  const hearing = part ? await getHearing(part).catch(() => null) : null
  if (!hearing) return goesBySubIssues(court) ? issueHref(court, key) : null
  const owner =
    hearing.court === court ? issueOfCommittee(hearing.committeeCode) : null
  return owner && !goesBySubIssues(court)
    ? hearingHref(court, owner, hearing.id)
    : maple.hearing({ eventId: hearing.id })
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
