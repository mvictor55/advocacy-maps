import {
  alsoIn,
  chosenIn,
  committeeInText,
  issueOfCommittee,
  sentToCommittee,
  ThreadBill
} from "../../functions/src/shared"
import type { IssueKey } from "../getStarted/issues"
import type { IndexedHearing } from "./catalog"
import { officialTopic } from "./hearingNames"
import { everyNumber, isSorted, Proposal } from "./proposals"

/**
 * What the Legislature's record says of who has a proposal: the committees
 * that heard it, when, and what they called the hearing or, before any did,
 * the committee it was sent to. The pages show it apart from MAPLE's sorting
 * (functions/src/shared/issueRecord.ts).
 */

/** A hearing as the record is quoted from it. */
export type RecordHearing = {
  /** In milliseconds. */
  startsAt: number
  /** The committee, as a line of text names it: "Revenue Committee". */
  committee: string
  code: string | null
  /** The committee's own topic; null where it gave none that says
   * anything. */
  topic: string | null
}

/** The hearings a page's proposals were at, by the Legislature's number. */
export type RecordHearings = Record<number, RecordHearing>

/** The committee a proposal was sent to, and the day. */
export type SentTo = { committee: string; date: string | null }

export const recordHearing = ({
  startsAt,
  committee,
  committeeCode,
  label
}: Pick<
  IndexedHearing,
  "startsAt" | "committee" | "committeeCode" | "label"
>): RecordHearing | null =>
  committee
    ? {
        startsAt,
        committee: committeeInText(committee),
        code: committeeCode,
        topic: officialTopic(label, committee)
      }
    : null

/** The committee some bills were last sent to that takes bills on a subject:
 * a committee can send a bill on to another, and the last has it. For bills
 * only ever sent to ones that take them on every subject, such as Ways and
 * Means, the first of those. */
export function sentTo(
  bills: Pick<ThreadBill, "actions" | "dates">[]
): SentTo | null {
  let last: (SentTo & { general: boolean }) | null = null
  for (const { actions, dates } of bills)
    actions.forEach((action, i) => {
      const sent = sentToCommittee(action)
      if (!sent) return
      const date = dates?.[i] ?? null
      const { general } = sent
      const over =
        !last ||
        (general === last.general
          ? general
            ? (date ?? "") < (last.date ?? "")
            : (date ?? "") >= (last.date ?? "")
          : last.general)
      if (over) last = { committee: committeeInText(sent.name), date, general }
    })
  if (!last) return null
  const { committee, date } = last as SentTo
  return { committee, date }
}

/** Proposals with the record of each: every hearing any version of it was
 * at, whichever committee held it, the earliest first; for one that had none,
 * the committee it was sent to. */
export function withRecord(
  proposals: Proposal[],
  hearings: IndexedHearing[],
  bills: ReadonlyMap<string, ThreadBill>
): { proposals: Proposal[]; hearings: RecordHearings } {
  const byBill = new Map<string, number[]>()
  const all: RecordHearings = {}
  for (const hearing of [...hearings].sort(
    (a, b) => a.startsAt - b.startsAt || a.id - b.id
  )) {
    const record = recordHearing(hearing)
    if (!record) continue
    all[hearing.id] = record
    for (const id of hearing.billIds)
      byBill.set(id, [...(byBill.get(id) ?? []), hearing.id])
  }
  const used: RecordHearings = {}
  const told = proposals.map(proposal => {
    const numbers = everyNumber(proposal)
    const heardBy = Array.from(
      new Set(numbers.flatMap(id => byBill.get(id) ?? []))
    ).sort((a, b) => all[a].startsAt - all[b].startsAt || a - b)
    for (const id of heardBy) used[id] = all[id]
    return {
      ...proposal,
      heardBy,
      sentTo:
        heardBy.length > 0
          ? null
          : sentTo(
              numbers.flatMap(id => {
                const bill = bills.get(id)
                return bill ? [bill] : []
              })
            )
    }
  })
  return { proposals: told, hearings: used }
}

/** Proposals an issue lists, each with the other issues it is in too, beside
 * those of its sub-issues (`under`): those the record puts it in (`also`),
 * being the committees' that heard it or, before any did, that of the one it
 * was sent to; and those MAPLE chose (`alsoChosen`). */
export function withPlaces(
  court: number,
  key: IssueKey,
  proposals: Proposal[],
  hearings: Pick<IndexedHearing, "billIds" | "committee" | "committeeCode">[],
  bills: ReadonlyMap<string, Pick<ThreadBill, "actions" | "dates">> = new Map()
): Proposal[] {
  // A bill's history names the committee it was sent to, and gives no code.
  const codes = new Map(
    hearings.flatMap(({ committee, committeeCode }) =>
      committee ? [[committeeInText(committee), committeeCode] as const] : []
    )
  )
  const heardBy = new Map<string, (string | null)[]>()
  for (const { billIds, committeeCode } of hearings)
    for (const id of billIds)
      heardBy.set(id, [...(heardBy.get(id) ?? []), committeeCode])
  return proposals.map(proposal => {
    const numbers = everyNumber(proposal)
    const heard = numbers.flatMap(id => heardBy.get(id) ?? [])
    const sent = sentTo(numbers.flatMap(id => bills.get(id) ?? []))
    const committees =
      heard.length > 0 ? heard : [codes.get(sent?.committee ?? "") ?? null]
    const about = proposal.under?.map(({ issue }) => issue) ?? [key]
    const byRecord = alsoIn(about, committees)
    const byMaple = chosenIn(court, numbers).filter(
      issue => !about.includes(issue) && !byRecord.includes(issue)
    )
    const [also, alsoChosen] = [byRecord, byMaple].map(issues =>
      issues.filter(issue => issue !== key)
    )
    return {
      ...proposal,
      ...(also.length > 0 && { also }),
      ...(alsoChosen.length > 0 && { alsoChosen }),
      ...(byMaple.includes(key) && { chosen: true as const }),
      // One no committee is known to have is here all the same, unless MAPLE
      // put it here.
      ...((alsoIn([], committees).includes(key) ||
        (!byMaple.includes(key) && !isSorted(proposal, key))) && {
        byCommittee: true as const
      })
    }
  })
}

/** The committees a proposal went to, as a line of text names them, each once:
 * those that heard it or, before any did, the one it was sent to. */
export const committeesNamed = (
  { heardBy, sentTo }: Pick<Proposal, "heardBy" | "sentTo">,
  hearings: RecordHearings
): string[] => {
  const heard = (heardBy ?? []).flatMap(id => hearings[id]?.committee ?? [])
  return heard.length > 0
    ? Array.from(new Set(heard))
    : sentTo
    ? [sentTo.committee]
    : []
}

/** The committee more than half of a list went to, so that the list can name
 * it once, over its rows; null where there is none, and for a list of one. */
export function usualCommittee(
  proposals: Pick<Proposal, "heardBy" | "sentTo">[],
  hearings: RecordHearings
): string | null {
  const counts = new Map<string, number>()
  for (const proposal of proposals)
    for (const name of committeesNamed(proposal, hearings))
      counts.set(name, (counts.get(name) ?? 0) + 1)
  const [most] = [...counts].sort(([, a], [, b]) => b - a)
  return most && proposals.length > 1 && most[1] * 2 > proposals.length
    ? most[0]
    : null
}

/** The one committee a proposal's record names, which its page then calls "the
 * committee"; null where it names several, or none. */
export function soleCommittee({
  hearings,
  sentTo
}: {
  hearings: Pick<RecordHearing, "committee">[]
  sentTo: SentTo | null
}): string | null {
  const names = new Set(
    hearings.length > 0
      ? hearings.map(({ committee }) => committee)
      : sentTo
      ? [sentTo.committee]
      : []
  )
  return names.size === 1 ? [...names][0] : null
}

/** The codes of the committees that heard a proposal, each once. */
export const committeesOf = (
  { heardBy }: Pick<Proposal, "heardBy">,
  hearings: RecordHearings
): (string | null)[] =>
  Array.from(new Set((heardBy ?? []).map(id => hearings[id]?.code ?? null)))

/** A committee with at least this many of a list's proposals has a choice of
 * its own in the filter by who heard them. */
export const OWN_CHOICE_FROM = 10

/** The two choices that are no one committee. */
export const OTHER_COMMITTEES = "other"
export const NOT_HEARD = "none"

export type HeardByChoice = {
  /** A committee's code, or one of the two above. */
  value: string
  /** The committee's name; null for those two. */
  name: string | null
  has: (proposal: Proposal) => boolean
}

/** The choices of who heard a list's proposals: the issue's own committees,
 * any other with ten or more, then the rest together, and those no committee
 * has heard. One that would hold nothing is left out. A proposal two
 * committees heard is under both. */
export function heardByChoices(
  issueKey: string,
  proposals: Proposal[],
  hearings: RecordHearings
): HeardByChoice[] {
  const names = new Map<string, string>()
  const counts = new Map<string, number>()
  for (const proposal of proposals)
    for (const code of committeesOf(proposal, hearings))
      if (code) counts.set(code, (counts.get(code) ?? 0) + 1)
  for (const { code, committee } of Object.values(hearings))
    if (code) names.set(code, committee)
  const isOwn = (code: string) => issueOfCommittee(code) === issueKey
  const byCount = [...counts].sort(
    ([a, x], [b, y]) => y - x || a.localeCompare(b)
  )
  const single = [
    ...byCount.filter(([code]) => isOwn(code)),
    ...byCount.filter(([code, n]) => !isOwn(code) && n >= OWN_CHOICE_FROM)
  ].map(([code]) => code)
  const choices: HeardByChoice[] = [
    ...single.map(code => ({
      value: code,
      name: names.get(code) ?? code,
      has: (proposal: Proposal) =>
        committeesOf(proposal, hearings).includes(code)
    })),
    {
      value: OTHER_COMMITTEES,
      name: null,
      has: proposal =>
        committeesOf(proposal, hearings).some(
          code => code === null || !single.includes(code)
        )
    },
    {
      value: NOT_HEARD,
      name: null,
      has: proposal => committeesOf(proposal, hearings).length === 0
    }
  ]
  return choices.filter(({ has }) => proposals.some(has))
}

const DAY = /^(\d{4})-(\d{2})-(\d{2})/

const MONTHS =
  "Jan. Feb. March April May June July Aug. Sept. Oct. Nov. Dec.".split(" ")

/** A day as the record's lines write it, "Sept. 15, 2025": in Massachusetts,
 * for a hearing's time; as written, for a dated action. */
export function recordDay(day: number | string): string {
  const iso =
    typeof day === "string"
      ? day
      : new Intl.DateTimeFormat("en-CA", {
          timeZone: "America/New_York",
          year: "numeric",
          month: "2-digit",
          day: "2-digit"
        }).format(new Date(day))
  const parts = DAY.exec(iso)
  return parts
    ? `${MONTHS[Number(parts[2]) - 1]} ${Number(parts[3])}, ${parts[1]}`
    : ""
}
