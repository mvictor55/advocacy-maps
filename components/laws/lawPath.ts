import type { BillHistory } from "../db/bills"
import { hearingDatesFromHistory } from "../bill/v2/hearingHistory"
import { isRollCall, parseRollCallLine } from "../bill/rollCalls"
import { oneLineActionText } from "../bill/v2/actionText"
import { DatedAction, kindOf } from "../issues/journey"
import type { SessionLaw } from "../wrapped/types"

/**
 * How a bill became law: the steps from the first bills filed to the act, in
 * date order, each in plain words and with the lines of the Legislature's
 * record it is read from.
 *
 * It tells what a proposal's page tells (components/issues/journey.ts,
 * lineageChart.ts) as one story for a reader who does not know that a bill
 * changes number. A number the record ties to the law is one of:
 *
 * - filed: a bill somebody filed;
 * - draft: a committee's own version, of one or more bills or of its own;
 * - text: a text offered to take the place of a bill's, by a committee or a
 *   member, which is how one chamber answers the other's bill;
 * - substitute: a version a chamber took in place of a bill on its floor;
 * - amended: a version printed under a new number, with a chamber's
 *   amendments in it;
 * - conference: the version a conference committee wrote;
 * - split: a part of the budget the Governor sent back, which went on as a
 *   bill of its own.
 *
 * Which one it is comes from its own record's first lines, in the
 * Legislature's words. Nothing says what a step changed in the text: that
 * takes reading both (components/issues/TextCompare.tsx).
 */
export type VersionKind =
  | "filed"
  | "draft"
  | "text"
  | "substitute"
  | "amended"
  | "conference"
  | "split"

export type Chamber = "House" | "Senate"

/** A bill behind a law, as its record is read. */
export type PathBill = {
  id: string
  title: string
  sponsor: string | null
  history: DatedAction[]
}

export type Tally = { yeas: number; nays: number }

/** What the record says, and on which bill. */
export type Said = { bill: string; action: string }

type StepBase = { date: string | null; said: Said[] }

/** Who wrote a version: a committee, by its name alone ("Education"), or a
 * member. */
export type Author = { committee: string } | { member: string }

export type PathStep = StepBase &
  (
    | { kind: "filed"; bills: { id: string; sponsor: string | null }[] }
    | { kind: "hearing"; bills: string[]; committee: string | null }
    | { kind: "advanced"; bills: string[]; committee: string | null }
    | {
        kind: "draft" | "text" | "substitute" | "conference" | "split"
        bill: string
        by: Author | null
        /** The numbers the record says it was made from. */
        from: string[]
        /** The bill whose text it was offered to replace. */
        replaces: string[]
      }
    | {
        kind: "passed"
        bill: string
        chamber: Chamber
        tally: Tally | null
        /** The number the version it passed was printed under, where the
         * chamber's amendments gave it a new one. */
        as: string | null
      }
    | { kind: "amended"; bill: string; chamber: Chamber; from: string[] }
    | { kind: "named"; bill: string }
    | { kind: "concurred"; bill: string; chamber: Chamber; further: boolean }
    | {
        kind: "agreed" | "enacted"
        bill: string
        votes: { chamber: Chamber; tally: Tally | null }[]
      }
    | { kind: "sentBack"; bill: string }
    /** An initiative petition the Legislature did not pass, which left it to
     * the voters. */
    | { kind: "notEnacted"; bill: string }
    | { kind: "law"; bill: string }
  )

const CONFERENCE = /^reported from the committee of conference/i
/** "Reported from the committee on Education"; the record misspells "from"
 * now and then. */
const FROM_COMMITTEE =
  /^reported (?:from|form|by) the (?:temporary )?committee on (.+)$/i
/** A committee in a sponsor's place: "Joint Committee on Education". */
const COMMITTEE_SPONSOR =
  /^(?:temporary )?(?:joint |(house |senate ))?committee on (.+)$/i
const AMENDED =
  /^(?:text of )?[HS]\.?\s?\d+,? (?:re|pub)?(?:lished|printed),? as amended/i
const TEXT_OFFERED =
  /^text of an amendment\b|^(?:recommended )?new text(?: \([^)]*\))? (?:of|for)\b/i
const DRAFT_OF =
  /^(?:recommended )?new draft(?: \([^)]*\))? (?:of|for)\b|^substituted as a new draft for|^reported on\b|^also based on/i
const PENDING_DRAFT = /^pending new draft of/i
const SUBSTITUTED = /^substituted\b.*\bfor\b/i
const SPLIT = /^enacted as section \d+ of the general appropriation bill/i
const REFERRED = /referred to the committee on ([^;]+?)(?:\s+with the|$)/i
/** The committees every bill goes through, whatever its subject. */
const PROCEDURE = /\brules\b|steering|third reading/i
const CONCURRED =
  /^(house|senate) concurred in the (?:house|senate) amendments?\b(.*)/i
const BILL_NUMBER = /\b([HS])\.?\s?(\d+)\b/g

const day = (date: string | null) =>
  /^\d{4}-\d{2}-\d{2}/.exec(date ?? "")?.[0] ?? null

const text = (line: DatedAction) =>
  oneLineActionText(line.action).replace(/\s*[-–]\s*$/, "")

/** The chamber whose number a bill has. */
const chamberOf = (id: string): Chamber => (id[0] === "S" ? "Senate" : "House")

const branchOf = (branch: string): Chamber | null =>
  /^house$/i.test(branch.trim())
    ? "House"
    : /^senate$/i.test(branch.trim())
    ? "Senate"
    : null

const nextDay = (iso: string) =>
  new Date(Date.parse(iso) + 86_400_000).toISOString().slice(0, 10)

const refsIn = (line: string, except: string) =>
  Array.from(line.matchAll(BILL_NUMBER), m => `${m[1]}${m[2]}`).filter(
    id => id !== except
  )

/** A committee's name alone. The record writes the Judiciary with and without
 * "The". */
const committeeName = (name: string) =>
  name
    .trim()
    .replace(/^the /i, "")
    .replace(/, acting concurrently$/i, "")

/** The committee a bill's sponsor is, where it is one. A conference's report
 * has its bill's short name there, and a few records "NONE". */
const committeeOf = (sponsor: string | null) => {
  const found = COMMITTEE_SPONSOR.exec(sponsor?.trim() ?? "")
  return found ? `${found[1] ?? ""}${found[2]}`.trim() : null
}

/** How many lines a new number's record can take to say where it came
 * from. */
const OPENING = 5

/** Which kind of version a bill is, by how its record opens. */
export function versionOf(bill: PathBill): {
  kind: VersionKind
  by: Author | null
  from: string[]
  replaces: string[]
  said: string[]
} {
  const first = day(bill.history[0]?.date ?? null)
  const opening = bill.history
    .slice(0, OPENING)
    .filter(({ date }) => !first || (day(date) ?? first) <= nextDay(first))
    .map(text)
  const found = (test: RegExp) => opening.filter(line => test.test(line))
  const cites = (lines: string[]) => [
    ...new Set(lines.flatMap(line => refsIn(line, bill.id)))
  ]
  const reportedBy = opening.flatMap(l => FROM_COMMITTEE.exec(l)?.[1] ?? [])[0]
  const committee = reportedBy ?? committeeOf(bill.sponsor)
  const by: Author | null = committee
    ? { committee: committeeName(committee) }
    : bill.sponsor && !/^none$/i.test(bill.sponsor)
    ? { member: bill.sponsor }
    : null
  const none = { from: [], replaces: [], said: [] }

  const reported = found(CONFERENCE)
  if (reported.length > 0) {
    const said = [...reported, ...found(/^reported on /i)]
    return {
      kind: "conference",
      by: null,
      from: cites(said),
      replaces: [],
      said
    }
  }
  const split = found(SPLIT)
  if (split.length > 0)
    return {
      kind: "split",
      by: null,
      from: cites(split),
      replaces: [],
      said: split
    }
  const amended = found(AMENDED).slice(0, 1)
  if (amended.length > 0)
    return {
      kind: "amended",
      by: null,
      from: cites(amended),
      replaces: [],
      said: amended
    }
  const offered = found(TEXT_OFFERED)
  if (offered.length > 0)
    return {
      kind: "text",
      by,
      from: [],
      replaces: cites(offered),
      said: [...found(FROM_COMMITTEE).slice(0, 1), ...offered]
    }
  const drafts = found(DRAFT_OF)
  // The House enters its draft as pending, then as made.
  const told = drafts.length > 0 ? drafts : found(PENDING_DRAFT)
  if (committee)
    return {
      kind: "draft",
      by,
      from: cites(told.length > 0 ? told : found(SUBSTITUTED)),
      replaces: [],
      said: [
        ...found(FROM_COMMITTEE).slice(0, 1),
        ...(told.length > 0 ? told : found(SUBSTITUTED))
      ]
    }
  const substituted = found(SUBSTITUTED)
  if (told.length > 0 || substituted.length > 0) {
    const said = told.length > 0 ? told : substituted
    return { kind: "substitute", by, from: cites(said), replaces: [], said }
  }
  return { kind: "filed", by, ...none }
}

const ORDER: PathStep["kind"][] = [
  "filed",
  "hearing",
  "advanced",
  "split",
  "draft",
  "text",
  "substitute",
  "amended",
  "passed",
  "named",
  "conference",
  "concurred",
  "agreed",
  "enacted",
  "sentBack",
  "notEnacted",
  "law"
]

/** The committee a bill went to for its subject: the last its record names
 * that is not one every bill goes through. */
const subjectCommittee = (history: DatedAction[]) => {
  const names = history
    .flatMap(line => REFERRED.exec(text(line))?.[1] ?? [])
    .map(committeeName)
    .filter(name => !PROCEDURE.test(name))
  return names[names.length - 1] ?? null
}

/** A day as a hearing's notice writes it, "05/12/2025". */
const asNoticed = (iso: string) =>
  `${iso.slice(5, 7)}/${iso.slice(8, 10)}/${iso.slice(0, 4)}`

const tallyOf = (line: DatedAction): Tally | null => {
  const cited = parseRollCallLine(text(line), 0, line.date, line.branch)
  return cited && isRollCall(cited) && !cited.quorum
    ? { yeas: cited.yeas, nays: cited.nays }
    : null
}

/**
 * The steps of a law. `bills` are the numbers the record ties to it, the one
 * that became law among them. The last step is always the law itself, on the
 * day the Legislature's list of acts gives, as MAPLE's copy of a bill's
 * record can end before its signing.
 */
export function lawPathOf(
  law: Pick<SessionLaw, "bill" | "approved" | "type">,
  bills: PathBill[],
  now = Date.now()
): PathStep[] {
  const steps: PathStep[] = []
  const today = new Date(now).toISOString().slice(0, 10)
  const filed = new Map<string, Extract<PathStep, { kind: "filed" }>>()
  const hearings = new Map<string, Extract<PathStep, { kind: "hearing" }>>()
  const advances = new Map<string, Extract<PathStep, { kind: "advanced" }>>()

  for (const bill of bills) {
    const { history } = bill
    if (history.length === 0) continue
    const { kind, by, from, replaces, said } = versionOf(bill)
    const date = day(history[0].date)
    const quote = (lines: string[]): Said[] =>
      lines.map(action => ({ bill: bill.id, action }))
    if (kind === "filed") {
      const key = date ?? ""
      const step = filed.get(key) ?? { kind, date, bills: [], said: [] }
      step.bills.push({
        id: bill.id,
        sponsor: by && "member" in by ? by.member : null
      })
      filed.set(key, step)
    } else if (kind === "amended")
      steps.push({
        kind,
        date,
        bill: bill.id,
        chamber: chamberOf(bill.id),
        from,
        said: quote(said)
      })
    else
      steps.push({
        kind,
        date,
        bill: bill.id,
        by,
        from,
        replaces,
        said: quote(said)
      })

    // Its hearing, by the last notice of it that stands.
    const heardOn = hearingDatesFromHistory(
      history.map(h => ({ Action: h.action })) as BillHistory
    )
      .filter(d => d <= today)
      .pop()
    if (heardOn) {
      const at = history.findIndex(l => text(l).includes(asNoticed(heardOn)))
      const committee = subjectCommittee(history.slice(0, at + 1))
      const key = `${heardOn}|${committee}`
      const step = hearings.get(key) ?? {
        kind: "hearing" as const,
        date: heardOn,
        bills: [],
        committee,
        said: []
      }
      step.bills.push(bill.id)
      step.said.push(...quote(at < 0 ? [] : [text(history[at])]))
      hearings.set(key, step)
    }

    let advanced = false
    for (const [i, line] of history.entries()) {
      const words = text(line)
      const on = day(line.date)
      const at = { date: on, said: quote([words]) }
      const branch = branchOf(line.branch)
      const concurred = CONCURRED.exec(words)
      if (concurred) {
        steps.push({
          ...at,
          kind: "concurred",
          bill: bill.id,
          chamber: /^house/i.test(concurred[1]) ? "House" : "Senate",
          further: /further amendment/i.test(concurred[2])
        })
        continue
      }
      if (SPLIT.test(words)) continue
      const what = kindOf(words, line.branch, law.type === "ballot")
      if (what === "passed" && branch)
        steps.push({
          ...at,
          kind: "passed",
          bill: bill.id,
          chamber: branch,
          tally: tallyOf({ ...line, action: words }),
          as: null
        })
      else if (what === "conference") {
        const named = steps.find(s => s.kind === "named" && s.bill === bill.id)
        if (named) named.said.push(...at.said)
        else steps.push({ ...at, kind: "named", bill: bill.id })
      } else if (
        (what === "conferenceReport" || what === "enacted") &&
        branch
      ) {
        const kindNow = what === "enacted" ? "enacted" : "agreed"
        const vote = {
          chamber: branch,
          tally: tallyOf({ ...line, action: words })
        }
        const same = steps.find(
          (s): s is Extract<PathStep, { kind: "agreed" | "enacted" }> =>
            s.kind === kindNow &&
            s.bill === bill.id &&
            s.votes.every(v => v.chamber !== branch)
        )
        if (same) {
          same.votes.push(vote)
          same.said.push(...at.said)
          if (on && (!same.date || on > same.date)) same.date = on
        } else
          steps.push({ ...at, kind: kindNow, bill: bill.id, votes: [vote] })
      } else if (what === "sentBack")
        steps.push({ ...at, kind: "sentBack", bill: bill.id })
      else if (what === "notEnacted" && bill.id === law.bill)
        steps.push({ ...at, kind: "notEnacted", bill: bill.id })
      else if (what === "reported" && kind === "filed" && !advanced) {
        const from = FROM_COMMITTEE.exec(words)?.[1]
        const committee = from
          ? committeeName(from)
          : subjectCommittee(history.slice(0, i))
        // The House and Senate Rules committees pass every late bill along.
        if (committee === null || !PROCEDURE.test(committee)) {
          advanced = true
          const key = `${on}|${committee}`
          const step = advances.get(key) ?? {
            ...at,
            kind: "advanced" as const,
            bills: [],
            committee,
            said: []
          }
          step.bills.push(bill.id)
          step.said.push(...at.said)
          advances.set(key, step)
        }
      }
    }
  }

  steps.push(...filed.values(), ...hearings.values(), ...advances.values())
  return finish(steps, law)
}

/** Joins what one day's record tells twice, and puts the steps in order. */
function finish(
  steps: PathStep[],
  law: Pick<SessionLaw, "bill" | "approved">
): PathStep[] {
  const dropped = new Set<PathStep>()
  for (const step of steps) {
    // A chamber amends a bill, passes it and prints it under a new number, that
    // day or the next: one step.
    if (step.kind === "amended") {
      const passed = steps.find(
        (s): s is Extract<PathStep, { kind: "passed" }> =>
          s.kind === "passed" &&
          s.date !== null &&
          step.date !== null &&
          Math.abs(daysBetween(s.date, step.date)) <= 1 &&
          s.chamber === step.chamber &&
          s.as === null
      )
      if (passed) {
        passed.as = step.bill
        passed.said.unshift(...step.said)
        dropped.add(step)
      }
    }
    // A committee that reports a bill as a new draft is not two steps.
    if (
      step.kind === "advanced" &&
      steps.some(
        s =>
          s.kind === "draft" &&
          s.date === step.date &&
          step.bills.every(id => s.from.includes(id))
      )
    )
      dropped.add(step)
  }
  const sorted = steps
    .filter(s => !dropped.has(s))
    .sort(
      (a, b) =>
        (a.date ?? "9999").localeCompare(b.date ?? "9999") ||
        ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind)
    )
  return [
    ...sorted,
    { kind: "law", date: law.approved, bill: law.bill, said: [] }
  ]
}

/** The day so many days after a day, both "2026-06-26". */
export const daysAfter = (day: string, days: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000)
    .toISOString()
    .slice(0, 10)

/** Whole days between two calendar days. */
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)

/** The months a law took, to the nearest; 0 for under half of one. */
export const monthsBetween = (from: string, to: string) =>
  Math.round(daysBetween(from, to) / 30.44)

/** Whether the record runs to the last votes, which MAPLE's copy of a few
 * bills' does not. */
export const isWhole = (law: Pick<SessionLaw, "type">, steps: PathStep[]) =>
  law.type === "ballot" || steps.some(step => step.kind === "enacted")
