import type { End } from "components/issues/standing"
import {
  readFields,
  readTitles,
  readWithProposals
} from "components/issues/histories"
import { movedOn } from "components/issues/proposalNow"
import { wasHeard } from "components/issues/proposals"
import { issueSessions, sessionOver } from "components/issues/session"
import { ThreadBill } from "components/issues/threads"
import {
  lineageReach,
  numbersAmong,
  onwardLinks,
  proposalStands,
  Stage,
  STAGES
} from "functions/src/shared"

/**
 * The bills a member filed in a session that did not become law, for the
 * "Past bills" tab. How each ended is read by the rules every page reads it
 * by (functions/src/shared/stands.ts), from every number its proposal has, so
 * one that went on under another number is told of there and not called dead.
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
  /** How its proposal ended, under every number it has. */
  ended: HowItEnded
  /** The number its proposal went on under, where that is another: `sent`
   * there by the record, or further along by way of a bill filed under the
   * same title. `known` is whether MAPLE has that bill. */
  wentOnAs: { id: string; sent: boolean; known: boolean } | null
  /** How this number ended by itself, where the record did not send it on. */
  alone: HowItEnded | null
}

/** What the Legislature files under a member's name that is not a bill. A
 * resolve and an amendment to the constitution go the way of one. */
const BILLS = ["Bill", "Resolve", "Proposal for Constitutional Amendment"]

/** How each of some bills ended, the furthest along first. Those that became
 * law under their own number are left out, and those whose proposal did under
 * another are apart. */
export function howTheyEnded(ids: string[], bills: Map<string, ThreadBill>) {
  const numbersOf = numbersAmong(bills)
  const sentTo = lineageReach(bills, onwardLinks)
  const heard = (id: string) => wasHeard(bills.get(id)?.actions ?? [])
  const rows = ids.flatMap((id): PastBill[] => {
    const bill = bills.get(id)
    if (!bill) return []
    const numbers = numbersOf(id)
    const own = proposalStands([id], bills, heard)
    if (own.stage === "law") return []
    const { stage, end, carriedBy, aside } = proposalStands(
      numbers,
      bills,
      heard
    )
    const proposal = { billId: carriedBy, numbers, aside }
    // A number the record sent this one on to that MAPLE has no copy of.
    const lost = onwardLinks(bill).find(link => !bills.has(link.to))?.to
    const sent = sentTo(id).includes(carriedBy)
    // Where every number was set aside, a bill of the same title is no place
    // this one went on to.
    const moved =
      movedOn(proposal, id, numbers.filter(heard), bills) && (sent || !end)
    return [
      {
        id,
        title: bill.title,
        last: bill.lastDate ?? null,
        ended:
          end && !moved && !lost
            ? { stage, end: aside.find(a => a.id === id)?.end ?? end }
            : { stage, end },
        wentOnAs: moved
          ? { id: carriedBy, sent, known: true }
          : lost
          ? { id: lost, sent: true, known: false }
          : null,
        alone: moved && !sent ? own : null
      }
    ]
  })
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
  const [titled, kinds] = await Promise.all([
    readTitles(court, filed),
    readFields(
      filed.map(id => `generalCourts/${court}/bills/${id}`),
      ["content.LegislationTypeName"]
    )
  ])
  const areBills = new Set(
    kinds.flatMap(({ name, fields }) => {
      const kind =
        fields?.content?.mapValue?.fields?.LegislationTypeName?.stringValue
      return kind && BILLS.includes(kind) ? [name.split("/").pop()!] : []
    })
  )
  const own = [...titled.values()].filter(({ id }) => areBills.has(id))
  if (own.length === 0) return { notLaw: [], lawAsAnother: [] }
  return howTheyEnded(
    own.map(({ id }) => id),
    await readWithProposals(court, own)
  )
}
