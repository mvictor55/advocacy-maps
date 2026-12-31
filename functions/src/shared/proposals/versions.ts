import { studyOrders, ThreadBill, unknownRefs } from "../lineage"
import { Stage, stageOf, STAGES } from "../stage"
import { lastDone, SetAside, setAsideBy } from "../setAside"
import { byNumber } from "./group"
import { Move, movesAmong } from "./moves"
import { proposalOf } from "./saved"

/**
 * One idea from version to version, read from the bills at hand.
 *
 * A proposal is the bills with the same text (group.ts), and is named by the
 * first of them by number (its lead). Where a new draft replaced one of them,
 * or it was attached to another bill, the record leads on to another proposal
 * (moves.ts). A list shows an idea at its newest version, with the ones before
 * it folded under it.
 *
 * Every bill has its own status, read from its own record: a House bill can be
 * sent to study while the Senate bill with the same text goes on.
 */

/** Where one bill stands. */
export type BillStatus = {
  id: string
  title: string
  /** How far it got, with what it had reached under the numbers it replaced. */
  stage: Stage
  /** How it was set aside, where its own latest action did that. */
  end: SetAside | null
  /** Where it went: the bills that replaced it, that it was attached to or
   * that it is a printed text of. None for a bill that is still its own. */
  went: Pick<Move, "to" | "how">[]
  /** The last thing done to it, in the Legislature's words. */
  latest: { action: string; date: string | null } | null
}

/** Whether a bill's history has a hearing whose day has come. Some hearings
 * are on a bill's record and not on MAPLE's list of hearings. */
export const wasHeard = (actions: readonly string[], now = Date.now()) =>
  actions.some(action => {
    const day =
      /^hearing (?:re)?scheduled (?:for|to) (\d+)\/(\d+)\/(\d{4})/i.exec(
        action.trim()
      )
    return day !== null && Date.UTC(+day[3], +day[1] - 1, +day[2]) < now
  })

export type Versions = ReturnType<typeof readVersions>

/**
 * Reads the versions of what the bills at hand propose. `heard` says whether
 * MAPLE has a hearing that was held on a bill, beside what the bill's own
 * record says.
 */
export function readVersions(
  bills: Map<string, ThreadBill>,
  {
    heard = () => false,
    now = Date.now()
  }: { heard?: (id: string) => boolean; now?: number } = {}
) {
  const moves = movesAmong(bills)
  const from = new Map<string, Move[]>()
  const into = new Map<string, Move[]>()
  const push = (map: Map<string, Move[]>, id: string, move: Move) => {
    const own = map.get(id)
    if (own) own.push(move)
    else map.set(id, [move])
  }
  for (const move of moves) {
    push(from, move.from, move)
    push(into, move.to, move)
  }

  /** The bills of the proposal a bill is in, by number. */
  const numbersOf = (id: string): readonly string[] => {
    const bill = bills.get(id)
    return bill ? proposalOf(bill) : [id]
  }
  /** The first of them, which names the proposal. */
  const leadOf = (id: string) => numbersOf(id)[0]

  const orders = studyOrders(bills.values())
  const ends = new Map<string, SetAside | null>()
  const endOf = (id: string): SetAside | null => {
    let end = ends.get(id)
    if (end === undefined) {
      const last = lastDone(bills.get(id)?.actions ?? [])
      // Sent to a study order under its number alone.
      const [, chamber, number] =
        /^accompanied ([HS])\.?\s?(\d+)$/i.exec(last?.trim() ?? "") ?? []
      end = orders.has(`${chamber}${number}`) ? "study" : setAsideBy(last)
      ends.set(id, end)
    }
    return end
  }
  /** Where a bill went. One set aside since then went nowhere. */
  const wentFrom = (id: string): Move[] => (endOf(id) ? [] : from.get(id) ?? [])

  const historyOf = (id: string) => {
    const bill = bills.get(id)
    return (bill?.actions ?? []).map((action, i) => ({
      action,
      branch: bill?.branches?.[i] ?? ""
    }))
  }
  /** A bill and the numbers it replaced, back to the first. */
  const replacedBy = (id: string) => {
    const all = [id]
    for (let at = 0; at < all.length; at++)
      for (const move of into.get(all[at]) ?? [])
        if (move.how === "replaced" && !all.includes(move.from))
          all.push(move.from)
    return all
  }

  const statuses = new Map<string, BillStatus>()
  const statusOf = (id: string): BillStatus => {
    const known = statuses.get(id)
    if (known) return known
    const bill = bills.get(id)
    const line = replacedBy(id)
    const last = lastDone(bill?.actions ?? [])
    const status: BillStatus = {
      id,
      title: bill?.title ?? "",
      stage: stageOf(
        line.map(historyOf),
        line.some(n => heard(n) || wasHeard(bills.get(n)?.actions ?? [], now))
      ),
      end: endOf(id),
      went: wentFrom(id).map(({ to, how }) => ({ to, how })),
      latest:
        last === undefined
          ? null
          : {
              action: last.replace(/\s+/g, " ").trim(),
              date: bill?.dates?.[bill.actions.lastIndexOf(last)] ?? null
            }
    }
    statuses.set(id, status)
    return status
  }

  /** Whether a bill is still going, itself or as what it went into. */
  const isAlive = (id: string, seen: string[] = []): boolean => {
    if (endOf(id)) return false
    const to = wentFrom(id).filter(move => !seen.includes(move.to))
    return to.length === 0 || to.some(m => isAlive(m.to, [...seen, id]))
  }

  /** The furthest along of some bills: one not set aside and not replaced
   * before any that is, then by its step, its latest day and its number. */
  const furthest = (ids: readonly string[]): string => {
    const rank = (id: string) => {
      const { end, went, stage } = statusOf(id)
      return (end ? 0 : went.length > 0 ? 100 : 200) + STAGES.indexOf(stage)
    }
    const last = (id: string) => bills.get(id)?.lastDate ?? ""
    return [...ids].sort(
      (a, b) =>
        rank(b) - rank(a) || last(b).localeCompare(last(a)) || byNumber(a, b)
    )[0]
  }

  // From proposal to proposal. One MAPLE has no copy of has no page, so the
  // version before it is the newest there is to show.
  const nextOf = (lead: string) =>
    Array.from(
      new Set(
        numbersOf(lead).flatMap(id =>
          wentFrom(id).flatMap(m => (bills.has(m.to) ? [leadOf(m.to)] : []))
        )
      )
    ).filter(next => next !== lead)
  const beforeOf = (lead: string) =>
    Array.from(
      new Set(
        numbersOf(lead).flatMap(id =>
          (into.get(id) ?? [])
            .filter(
              move => bills.has(move.from) && wentFrom(move.from).includes(move)
            )
            .map(move => leadOf(move.from))
        )
      )
    )
      .filter(before => before !== lead)
      .sort(byNumber)
  const reachedFrom = (lead: string, step: (lead: string) => string[]) => {
    const all = [lead]
    for (let at = 0; at < all.length; at++)
      for (const next of step(all[at])) if (!all.includes(next)) all.push(next)
    return all
  }

  /**
   * The newest versions of the proposal a bill is in, by their leads: itself
   * where nothing came after it, and more than one where it went two ways.
   */
  const newestOf = (id: string): string[] => {
    const lead = leadOf(id)
    const all = reachedFrom(lead, nextOf)
    const newest = all.filter(next => nextOf(next).length === 0)
    if (newest.length > 0) return newest.sort(byNumber)
    // The record leads round in a circle, which it never should.
    return [leadOf(furthest(all.flatMap(numbersOf)))]
  }

  /** The versions before one, by their leads, the nearest first. */
  const earlierOf = (lead: string): string[] =>
    reachedFrom(lead, beforeOf).slice(1)
  /** The versions after one, the nearest first. */
  const laterOf = (lead: string): string[] => reachedFrom(lead, nextOf).slice(1)

  return {
    moves,
    numbersOf,
    leadOf,
    statusOf,
    isAlive,
    furthest,
    nextOf,
    beforeOf,
    newestOf,
    earlierOf,
    laterOf,
    /** The moves that send a bill on, and those that lead to it. */
    movesFrom: (id: string) => wentFrom(id),
    movesInto: (id: string) =>
      (into.get(id) ?? [])
        .filter(move => wentFrom(move.from).includes(move))
        .sort((a, b) => byNumber(a.from, b.from))
  }
}

/** The bills to read next, to know the proposals of those at hand and what
 * came before and after: the others of each proposal, and those the records
 * name. */
export function nextToRead(known: Map<string, ThreadBill>): string[] {
  const next = new Set(unknownRefs(known))
  for (const bill of known.values())
    for (const id of proposalOf(bill)) if (!known.has(id)) next.add(id)
  return [...next]
}

/** How many times that is asked: enough for a bill redrafted in committee,
 * again in Ways and Means and again on the floor, with the other chamber's
 * bill read between. */
export const STEPS_TO_READ = 10
