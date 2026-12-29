import { BallotRecord, isInitiativePetition } from "../../functions/src/shared"
import type { MemberSearchIndex } from "../db"
import { getBallotRecords } from "../db/ballotRecords"
import type { BillHistory } from "../db/bills"
import { oneLineActionText } from "../bill/v2/actionText"
import { committeeReports } from "../bill/committeeVotes"
import type { CommitteeRecommendation } from "../hearing/hearing"
import { formatBillId } from "../formatting"
import { query } from "../getStarted/hearings"
import { HearingRecord, issueOfCommittee, toIndexed } from "../issues/catalog"
import { readAliveAs } from "../issues/histories"
import { namesOfHearing } from "../issues/hearingNames"
import { shortTitle } from "../issues/shortTitle"
import type { IssueKey } from "../getStarted/issues"
import { lastName } from "../LegislatorProfile/names"
import { hasPage } from "./pages"
import { queryDocs, readDocs } from "./read"
import { Stands, standsOf } from "./standing"

/**
 * What a committee's page and the list of committees show, read from the
 * committees' records, the bills' and the hearings search index.
 *
 * Everything here runs on the server, where the bills are read without their
 * text (read.ts), and what the browser is sent of each is a line's worth.
 */

export type Chamber = "House" | "Senate"
export type Kind = "Joint" | Chamber

/** A committee's record, as far as it is read here. */
export type CommitteeRecord = {
  id: string
  fetchedAt: string
  members?: { id: string; name: string }[]
  content: {
    FullName?: string
    Branch?: string
    Description?: string | null
    HouseChairperson?: { MemberCode?: string } | null
    SenateChairperson?: { MemberCode?: string } | null
    DocumentsBeforeCommittee?: string[]
    ReportedOutDocuments?: string[]
  }
}

const RECORD_FIELDS = [
  "fetchedAt",
  "members",
  "content.FullName",
  "content.Branch",
  "content.Description",
  "content.HouseChairperson",
  "content.SenateChairperson",
  "content.DocumentsBeforeCommittee",
  "content.ReportedOutDocuments"
]

const committeesOf = (court: number) => `generalCourts/${court}`

export const kindOf = (branch: string | undefined): Kind =>
  branch === "Joint" ? "Joint" : branch === "Senate" ? "Senate" : "House"

const tidy = (text: string | null | undefined) =>
  (text ?? "")
    .replace(/\u00ad/g, "")
    .replace(/\s+/g, " ")
    .trim()

const newestOf = (records: { fetchedAt: string }[]) =>
  records.reduce((a, r) => (r.fetchedAt > a ? r.fetchedAt : a), "")

const listed = (court: number, record: CommitteeRecord) => ({
  court,
  code: record.id,
  fetchedAt: record.fetchedAt,
  billCount:
    (record.content.DocumentsBeforeCommittee?.length ?? 0) +
    (record.content.ReportedOutDocuments?.length ?? 0)
})

/** A committee in the list of them. */
export type CommitteeEntry = {
  code: string
  name: string
  kind: Kind
  /** What the Legislature says it does, in its words. */
  description: string
}

/** The name a list is put in order by: "Ways and Means" of "House Committee
 * on Ways and Means", and "Judiciary" of "the Judiciary". */
export const subjectOf = (name: string) =>
  name.replace(/^.*?\bcommittee on (the )?/i, "")

/** The committees of a session with pages, by name. */
export function toEntries(
  court: number,
  records: CommitteeRecord[]
): CommitteeEntry[] {
  const newest = newestOf(records)
  return records
    .filter(record => hasPage(listed(court, record), newest))
    .map(record => ({
      code: record.id,
      name: tidy(record.content.FullName) || record.id,
      kind: kindOf(record.content.Branch),
      description: tidy(record.content.Description)
    }))
    .sort((a, b) => subjectOf(a.name).localeCompare(subjectOf(b.name)))
}

export const listCommittees = async (court: number) =>
  toEntries(
    court,
    await queryDocs<CommitteeRecord>(
      committeesOf(court),
      "committees",
      RECORD_FIELDS.filter(field => field !== "members")
    )
  )

/** A committee's record and whether it has a page; null where MAPLE has no
 * such committee. */
async function readCommittee(court: number, code: string) {
  const [[record], [newest]] = await Promise.all([
    readDocs<CommitteeRecord>(
      [`${committeesOf(court)}/committees/${code}`],
      RECORD_FIELDS
    ),
    queryDocs<{ fetchedAt: string }>(
      committeesOf(court),
      "committees",
      ["fetchedAt"],
      {
        orderBy: [
          { field: { fieldPath: "fetchedAt" }, direction: "DESCENDING" }
        ],
        limit: 1
      }
    )
  ])
  if (!record) return null
  return {
    record,
    open: hasPage(listed(court, record), newest?.fetchedAt ?? record.fetchedAt)
  }
}

/** Whether a committee has a page, for a link to it from a page read on the
 * server. */
export const committeeHasPage = async (court: number, code: string) =>
  (await readCommittee(court, code))?.open ?? false

export type Person = {
  code: string
  name: string
  /** Null for someone who is not in the session's list of members. */
  chamber: Chamber | null
}

export type People = { chairs: Person[]; members: Person[] }

/** Who is on a committee: its chairs, the Senate's first as the Legislature
 * lists them, then the rest by last name. */
export function peopleOf(
  record: CommitteeRecord,
  index: MemberSearchIndex | undefined
): People {
  const known = new Map(
    [...(index?.senators ?? []), ...(index?.representatives ?? [])].map(m => [
      m.MemberCode,
      m
    ])
  )
  const person = (code: string, name?: string): Person => {
    const member = known.get(code)
    return {
      code,
      name: member?.Name ?? name ?? code,
      chamber: member?.Branch ?? null
    }
  }
  const { SenateChairperson, HouseChairperson } = record.content
  const chairs = [SenateChairperson, HouseChairperson].flatMap(chair =>
    chair?.MemberCode ? [chair.MemberCode] : []
  )
  const members = (record.members ?? []).map(m => person(m.id, m.name))
  return {
    chairs: chairs.map(
      code => members.find(m => m.code === code) ?? person(code)
    ),
    members: members
      .filter(m => !chairs.includes(m.code))
      .sort(
        (a, b) =>
          lastName(a.name).localeCompare(lastName(b.name)) ||
          a.name.localeCompare(b.name)
      )
  }
}

/** A bill as it is read for a committee's lists. */
export type BillRecord = {
  id: string
  history?: BillHistory
  testimonyCount?: number
  /** Counted apart from testimony; missing where nobody has co-signed. */
  cosignCount?: number
  currentCommittee?: { id?: string } | null
  content?: {
    Title?: string
    LegislationTypeName?: string
    CommitteeRecommendations?: CommitteeRecommendation[]
  }
}

const BILL_FIELDS = [
  "history",
  "testimonyCount",
  "cosignCount",
  "currentCommittee.id",
  "content.Title",
  "content.LegislationTypeName"
]
/** With these too for the bills a committee has reported out, as they are
 * where its votes are. They are most of a bill's record, and a bill still
 * before a committee has none of that committee's worth reading. */
const REPORT_FIELDS = [...BILL_FIELDS, "content.CommitteeRecommendations"]

/** "Referred to the committee on Housing", "Discharged to the committee on
 * House Rules", "Referred to the committee on House Ways and Means with the
 * amendment pending". */
const REFERRAL =
  /\b(?:referred|discharged|recommitted)\b.*?\bto the (?:(house|senate) )?committee on\s+(?:the )?(.+?)\s*(?:,|\bwith the\b|$)/i

const sameName = (a: string, b: string) => {
  const key = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, "")
  return key(a) === key(b)
}

/**
 * Whether the last committee a bill's history sends it to is this one. The
 * history names a committee of one branch with the branch ("House Ways and
 * Means") and a joint one without ("Housing"), so `name` is the committee's
 * whole name.
 */
export function lastSentTo(history: BillHistory, name: string) {
  const last = history.flatMap(({ Action }) => {
    const sent = REFERRAL.exec(oneLineActionText(Action))
    return sent ? [`${sent[1] ?? ""} ${sent[2]}`] : []
  })
  const branch = /^(house|senate) /i.exec(name)?.[1] ?? ""
  return (
    last.length > 0 &&
    sameName(last[last.length - 1], `${branch} ${subjectOf(name)}`)
  )
}

/**
 * The bills before a committee and those it has reported out.
 *
 * Two records say which bills are before it: each bill's own, and the list
 * on the committee's. The bill's is taken. A bill only the committee lists
 * counts where the bill's history bears the committee out: the last
 * committee it was sent to is this one. A bill still before the committee is
 * not counted as reported out as well, though it may have sent part of it
 * on.
 */
export function sortBills(
  name: string,
  record: Pick<CommitteeRecord, "id" | "content">,
  own: BillRecord[],
  others: BillRecord[]
) {
  const before = new Map(own.map(bill => [bill.id, bill]))
  const byId = new Map(others.map(bill => [bill.id, bill]))
  for (const id of record.content.DocumentsBeforeCommittee ?? []) {
    const bill = byId.get(id)
    if (bill && !before.has(id) && lastSentTo(bill.history ?? [], name))
      before.set(id, bill)
  }
  const out = Array.from(new Set(record.content.ReportedOutDocuments ?? []))
    .filter(id => !before.has(id))
    .flatMap(id => byId.get(id) ?? [])
  return { before: Array.from(before.values()), out }
}

/** A bill in one of the lists, as the browser is sent it: a tuple, because
 * there can be over a thousand. */
export type ListedBill = [
  id: string,
  /** Without the "An Act relative to" most titles open with. */
  title: string,
  stands: Stands,
  /** How many people have testified on MAPLE. */
  testimony: number,
  /** The day of its latest action, "2026-03-18"; "" where it has none. */
  latest: string,
  /** How many have put their name to someone's testimony, where any have. */
  cosigns?: number,
  /** For one that was set aside, the number its proposal goes on under. */
  aliveAs?: string
]

/** A title this long is one that lists all a bill does. */
const TITLE_LENGTH = 200

const clip = (title: string) =>
  title.length <= TITLE_LENGTH
    ? title
    : `${title.slice(0, TITLE_LENGTH).replace(/[\s,;:]+\S*$/, "")}…`

const latestOf = (bill: BillRecord) =>
  (bill.history?.[bill.history.length - 1]?.Date ?? "").slice(0, 10)

type BallotRecords = Map<string, BallotRecord>

/** The records of the ballot questions that initiative petitions among some
 * bills became, by bill. Petitions go to a special joint committee, so a
 * committee's lists seldom hold one, and then nothing is read. */
async function ballotRecordsFor(court: number, bills: BillRecord[]) {
  const petitions = bills.some(b =>
    isInitiativePetition((b.history ?? []).map(h => h.Action))
  )
  return petitions ? getBallotRecords(court).catch(() => undefined) : undefined
}

/** Bills as the lists show them, the latest action first. */
export const toListed = (
  bills: BillRecord[],
  ballots?: BallotRecords,
  alive: Map<string, string> = new Map()
): ListedBill[] =>
  bills
    .map(
      (bill): ListedBill => [
        bill.id,
        clip(shortTitle(tidy(bill.content?.Title))) || bill.id,
        standsOf({
          id: bill.id,
          type: bill.content?.LegislationTypeName,
          history: bill.history ?? [],
          ballot: ballots?.get(bill.id)
        }),
        bill.testimonyCount ?? 0,
        latestOf(bill),
        ...((alive.has(bill.id)
          ? [bill.cosignCount ?? 0, alive.get(bill.id)]
          : bill.cosignCount
          ? [bill.cosignCount]
          : []) as [number?, string?])
      ]
    )
    .sort(
      (a, b) =>
        b[4].localeCompare(a[4]) ||
        a[0].localeCompare(b[0], "en", { numeric: true })
    )

/** How a committee's members voted on one recommendation, and the bills it
 * was made on: committees often take one vote on many. */
export type CommitteeVote = {
  date: string | null
  /** The Legislature's label for the recommendation: "Study". */
  action: string
  /** What was voted on, in the committee's words. */
  question: string | null
  bills: string[]
  /** Who voted how, as places in `Votes.voters`. */
  favorable: number[]
  adverse: number[]
  reserveRight: number[]
  noVoteRecorded: number[]
}

export type Votes = {
  /** The latest first. */
  votes: CommitteeVote[]
  voters: string[]
  /** How many of the bills reported out have a vote on record. */
  votedOn: number
}

/** The votes a committee has posted on the bills it reported out. */
export function votesOf(
  code: string,
  out: BillRecord[],
  nameOf: (memberCode: string) => string
): Votes {
  const votes = new Map<string, CommitteeVote>()
  const places = new Map<string, number>()
  const place = (member: string) => {
    if (!places.has(member)) places.set(member, places.size)
    return places.get(member)!
  }
  let votedOn = 0
  for (const bill of out) {
    let voted = false
    for (const report of committeeReports(
      bill.content?.CommitteeRecommendations
    )) {
      if (report.committeeCode !== code) continue
      for (const vote of report.votes) {
        voted = true
        const taken = {
          date: vote.date?.slice(0, 10) ?? null,
          action: report.action,
          question: tidy(vote.question) || null,
          favorable: vote.favorable.map(place),
          adverse: vote.adverse.map(place),
          reserveRight: vote.reserveRight.map(place),
          noVoteRecorded: vote.noVoteRecorded.map(place)
        }
        const key = JSON.stringify([
          taken,
          // The minute of the vote, where it has one.
          vote.date
        ])
        const same = votes.get(key)
        if (!same) votes.set(key, { ...taken, bills: [bill.id] })
        else if (!same.bills.includes(bill.id)) same.bills.push(bill.id)
      }
    }
    if (voted) votedOn++
  }
  return {
    votes: Array.from(votes.values()).sort(
      (a, b) =>
        (b.date ?? "").localeCompare(a.date ?? "") ||
        a.bills[0].localeCompare(b.bills[0], "en", { numeric: true })
    ),
    voters: Array.from(places.keys()).map(nameOf),
    votedOn
  }
}

/** A hearing in a committee's lists. */
export type CommitteeHearing = {
  /** The Legislature's number for it. */
  id: number
  startsAt: number
  /** What it was about, in the committee's words; null where it gave none. */
  name: string | null
  billCount: number
  /** Held with the other chamber's committee. */
  joint: boolean
}

export type Hearings = {
  /** The next first. */
  upcoming: CommitteeHearing[]
  /** The latest first. */
  past: CommitteeHearing[]
}

/** The two Ways and Means committees also hold hearings together, which the
 * Legislature lists under a joint committee with no bills of its own and so
 * no page: the budget's hearings. */
const HELD_TOGETHER: Record<string, string> = { H34: "J39", S30: "J39" }

/** More hearings than a committee holds in a session. */
const MAX_HEARINGS = 250

const BILL_NUMBER = /^[HS]\d+$/

export function toHearings(
  code: string,
  records: HearingRecord[],
  now = Date.now()
): Hearings {
  const all = records.map(record => {
    const { id, startsAt, label, billIds, committeeCode } = toIndexed(record)
    const { name } = namesOfHearing({ id, label })
    return {
      id,
      startsAt,
      // Some notices give the bill's number alone as the subject.
      name: name && BILL_NUMBER.test(name) ? formatBillId(name) : name,
      billCount: billIds.length,
      joint: committeeCode !== code
    }
  })
  const byDate = (a: CommitteeHearing, b: CommitteeHearing) =>
    a.startsAt - b.startsAt || a.id - b.id
  return {
    upcoming: all.filter(h => h.startsAt >= now).sort(byDate),
    past: all.filter(h => h.startsAt < now).sort((a, b) => byDate(b, a))
  }
}

async function readHearings(court: number, code: string) {
  const codes = [code, HELD_TOGETHER[code]].filter(Boolean)
  const [result] = await query<HearingRecord>([
    {
      collection: "hearings",
      q: "*",
      filter_by: `court:=${court} && committeeCode:=[${codes.join(",")}]`,
      sort_by: "startsAt:desc",
      per_page: MAX_HEARINGS,
      include_fields:
        "eventId,startsAt,committeeCode,committeeName,description,agendaTopics,billNumbers"
    }
  ])
  return toHearings(
    code,
    (result.hits ?? []).map(hit => hit.document)
  )
}

/** Whether the Legislature's own words about a committee give an address to
 * send testimony to. The page says so and links to them. */
export const givesAddress = (description: string) =>
  /testimon/i.test(description) && /\S@\S/.test(description)

export type CommitteePageProps = Omit<CommitteeEntry, "description"> & {
  court: number
  /** The Legislature's words, shown where MAPLE has none of its own. */
  description: string
  givesAddress: boolean
  issue: IssueKey | null
  /** When MAPLE last read the committee's record. */
  readAt: string
  people: People
  before: ListedBill[]
  out: ListedBill[]
  /** Its votes, on the bills it has reported out. */
  votes: Votes
  /** Null where the hearings could not be read just now. */
  hearings: Hearings | null
}

/**
 * A committee's page: everything it shows, `"official"` for a committee that
 * has no page here but is one of the Legislature's, and null for a code
 * that is no committee's.
 */
export async function loadCommittee(
  court: number,
  code: string
): Promise<CommitteePageProps | "official" | null> {
  const bill = (id: string) => `${committeesOf(court)}/bills/${id}`
  const [found, own, [index], hearings] = await Promise.all([
    readCommittee(court, code),
    queryDocs<BillRecord>(committeesOf(court), "bills", BILL_FIELDS, {
      where: {
        fieldFilter: {
          field: { fieldPath: "currentCommittee.id" },
          op: "EQUAL",
          value: { stringValue: code }
        }
      }
    }),
    readDocs<MemberSearchIndex>(
      [`${committeesOf(court)}/indexes/memberSearch`],
      ["representatives", "senators"]
    ),
    readHearings(court, code).catch(() => null)
  ])
  if (!found) return null
  if (!found.open) return "official"

  const { record } = found
  const { DocumentsBeforeCommittee = [], ReportedOutDocuments = [] } =
    record.content
  const has = new Set(own.map(b => b.id))
  const [unsure, reported] = await Promise.all([
    readDocs<BillRecord>(
      DocumentsBeforeCommittee.filter(id => !has.has(id)).map(bill),
      BILL_FIELDS
    ),
    readDocs<BillRecord>(ReportedOutDocuments.map(bill), REPORT_FIELDS)
  ])
  const name = tidy(record.content.FullName) || code
  const { before, out } = sortBills(name, record, own, [...unsure, ...reported])
  const [ballots, alive] = await Promise.all([
    ballotRecordsFor(court, [...before, ...out]),
    // Unread, a bill is told of by its own status alone.
    readAliveAs(
      court,
      [...before, ...out].map(({ id, content, history }) => ({
        id,
        title: content?.Title ?? "",
        actions: (history ?? []).map(h => h.Action)
      }))
    ).catch(() => new Map<string, string>())
  ])
  const names = new Map(
    [...(index?.senators ?? []), ...(index?.representatives ?? [])].map(m => [
      m.MemberCode,
      m.Name
    ])
  )
  const description = tidy(record.content.Description)
  return {
    court,
    code,
    name,
    kind: kindOf(record.content.Branch),
    description,
    givesAddress: givesAddress(description),
    issue: issueOfCommittee(code),
    readAt: record.fetchedAt,
    people: peopleOf(record, index),
    before: toListed(before, ballots, alive),
    out: toListed(out, ballots, alive),
    votes: votesOf(code, out, member => names.get(member) ?? member),
    hearings
  }
}
