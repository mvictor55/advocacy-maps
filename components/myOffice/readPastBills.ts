import type { End } from "components/issues/standing"
import { readFields, readWithLater } from "components/issues/histories"
import { issueSessions, sessionOver } from "components/issues/session"
import {
  byNumber,
  readVersions,
  Stage,
  STAGES,
  ThreadBill,
  Versions
} from "functions/src/shared"

/**
 * The bills a member filed in a session that did not become law, for the
 * "Past bills" tab. How each ended is read by the rules every page reads it
 * by (functions/src/shared/proposals/versions.ts), so one that went into
 * another bill is told of there and not called dead.
 */

/** The session the tab is about: the newest one that is over or, until one
 * is, the one now closing. */
export const pastSession = (sessions = issueSessions, now = Date.now()) =>
  sessions.find(court => sessionOver(court, now)) ??
  sessions[sessions.length - 1]

export type HowItEnded = { stage: Stage; end: End | null }

export type PastBill = {
  id: string
  title: string
  /** The day of its own last action. */
  last: string | null
  /** How it ended or, where it went on as another bill, how that one did. */
  ended: HowItEnded
  /** The bill it went on as, where that is another: `sent` there by the
   * record, or one with the same text that got further. `known` is whether
   * MAPLE has that bill. */
  wentOnAs: { id: string; sent: boolean; known: boolean } | null
  /** How this bill ended by itself, where the record did not send it on. */
  alone: HowItEnded | null
  /** The member's other bills for the same thing, which are not listed. */
  alsoNumbered: string[]
}

/** What the Legislature files under a member's name that is not a bill. A
 * resolve and an amendment to the constitution go the way of one. */
const BILLS = ["Bill", "Resolve", "Proposal for Constitutional Amendment"]

/** The member's bills that another of theirs stands for, each with that one: a
 * new draft that replaced it, or a bill with the same text. One a committee
 * attached to another keeps its own place. */
function numberedAgain(rows: PastBill[], versions: Versions) {
  const listed = new Set(rows.map(row => row.id))
  const next = new Map(
    rows.flatMap(({ id }) => {
      const on =
        versions
          .movesFrom(id)
          .find(move => listed.has(move.to) && move.how !== "attached")?.to ??
        versions
          .numbersOf(id)
          .filter(other => listed.has(other) && byNumber(id, other) < 0)
          .pop()
      return on ? [[id, on] as const] : []
    })
  )
  const last = (id: string) => {
    const seen = new Set([id])
    for (let to = next.get(id); to && !seen.has(to); to = next.get(id)) {
      seen.add(to)
      id = to
    }
    return id
  }
  return new Map(
    [...next.keys()].flatMap(id =>
      last(id) === id ? [] : [[id, last(id)] as const]
    )
  )
}

/** How each of some bills ended, the furthest along first. Those that became
 * law themselves are left out, and those that did as another bill are apart. A
 * member's bills for the same thing are listed once, under the last. */
export function howTheyEnded(ids: string[], bills: Map<string, ThreadBill>) {
  const versions = readVersions(bills)
  const standsOf = (id: string): HowItEnded => {
    const { stage, end } = versions.statusOf(id)
    return { stage, end }
  }
  const all = ids.flatMap((id): PastBill[] => {
    const bill = bills.get(id)
    const own = standsOf(id)
    if (!bill || own.stage === "law") return []
    const sent = versions.movesFrom(id).map(({ to }) => to)
    const next = versions.goesOnAs(id)
    const moved = next !== id
    // A bill the record sent this one on to that MAPLE has no copy of.
    const lost = moved ? undefined : sent[0]
    return [
      {
        id,
        title: bill.title,
        last: bill.lastDate ?? null,
        ended: standsOf(next),
        wentOnAs: moved
          ? { id: next, sent: sent.length > 0, known: true }
          : lost
          ? { id: lost, sent: true, known: false }
          : null,
        alone: moved && sent.length === 0 ? own : null,
        alsoNumbered: []
      }
    ]
  })
  const again = numberedAgain(all, versions)
  const rows = all
    .filter(({ id }) => !again.has(id))
    .map(row => ({
      ...row,
      alsoNumbered: [...again].flatMap(([id, to]) =>
        to === row.id ? [id] : []
      )
    }))
  const far = ({ ended }: PastBill) => STAGES.indexOf(ended.stage)
  rows.sort(
    (a, b) =>
      far(b) - far(a) ||
      +!!a.ended.end - +!!b.ended.end ||
      (b.last ?? "").localeCompare(a.last ?? "")
  )
  return {
    notLaw: rows.filter(row => row.ended.stage !== "law"),
    lawAsAnother: rows.filter(row => row.ended.stage === "law")
  }
}

/** `ids` is the numbers of the bills with a space between them, so that a
 * page asks again only when they change. */
export async function readPastBills(court: number, ids: string) {
  const filed = ids.split(" ").filter(Boolean)
  const kinds = await readFields(
    filed.map(id => `generalCourts/${court}/bills/${id}`),
    ["content.LegislationTypeName"]
  )
  const own = kinds.flatMap(({ name, fields }) => {
    const kind =
      fields?.content?.mapValue?.fields?.LegislationTypeName?.stringValue
    return kind && BILLS.includes(kind) ? [name.split("/").pop()!] : []
  })
  if (own.length === 0) return { notLaw: [], lawAsAnother: [] }
  return howTheyEnded(own, await readWithLater(court, own))
}
