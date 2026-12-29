import {
  lineageLinks,
  onwardLinks,
  reportsOn,
  studyOrders,
  ThreadBill
} from "./lineage"
import { readAction } from "./outcome"
import { Stage, stageOf, STAGES } from "./stage"

/**
 * Where a proposal stands, read from every bill number it has.
 *
 * The Legislature files one proposal under several numbers, most often a House
 * bill and its Senate companion, and committees act on each number apart: one
 * is sent to study while the other is reported and goes on. So:
 *
 * - A number is set aside where its own latest action set it aside, or where
 *   the record sent it on to another number and that one is set aside.
 * - A proposal is set aside only when every one of its numbers is.
 * - Any other proposal stands where its furthest live number stands. That
 *   number carries it: its title, its latest action and testimony on it.
 *
 * Every page, count and notice that says where a proposal stands reads it
 * here.
 */

/** How a bill was set aside: sent to study, recommended against by a
 * committee, or placed on file. */
export const SET_ASIDE = ["study", "adverse", "onFile"] as const
export type SetAside = (typeof SET_ASIDE)[number]

/** A bill placed on file is done for the session, as its own page says. */
const ON_FILE = /^placed on file/i

/** "Sections 45 to 72, inclusive, accompanied a study order": the rest of the
 * bill did not. */
const IN_PART = /^sections? \d/i

/** How one action sets a bill aside, or null where it does not. */
export const setAsideBy = (
  action: string | null | undefined
): SetAside | null => {
  const text = (action ?? "").trim()
  if (IN_PART.test(text)) return null
  const { outcome } = readAction(text)
  if (outcome === "study" || outcome === "adverse") return outcome
  return ON_FILE.test(text) ? "onFile" : null
}

const HEARING_DAY = /^hearing (?:re)?scheduled (?:for|to) (\d+\/\d+\/\d{4})/i
const hearingDay = (action: string) => HEARING_DAY.exec(action.trim())?.[1]

/**
 * The last thing done to a bill. The Legislature now and then posts the notice
 * of a hearing again, months after it was held and the bill was decided. A
 * notice at the end of a history, of a day an earlier notice named, is passed
 * over.
 */
export function lastDone(actions: string[]): string | undefined {
  let at = actions.length - 1
  for (; at > 0; at--) {
    const day = hearingDay(actions[at])
    if (!day || !actions.slice(0, at).some(a => hearingDay(a) === day)) break
  }
  return actions[at]
}

/** A bill number that was set aside, and how: by its own latest action or,
 * where it was `replaced`, by that of the number it was sent on to. */
export type AsideNumber = { id: string; end: SetAside; replaced?: true }

export type Stands = {
  /** The number that carries the proposal now. */
  carriedBy: string
  /** How the proposal was set aside, where every number of it was. */
  end: SetAside | null
  /** Its numbers that are not set aside. */
  live: string[]
  /** Those that are, and how. */
  aside: AsideNumber[]
  /** How far the live numbers got or, where none is live, all of them. */
  stage: Stage
}

/**
 * Where the proposal under some bill numbers stands. `bills` holds those of
 * them MAPLE has. One it has no copy of is not known to be set aside, so it is
 * taken for live. `heard` is whether a number was heard, for one whose history
 * goes no further.
 */
export function proposalStands(
  numbers: string[],
  bills: Map<string, ThreadBill>,
  heard: (id: string) => boolean = () => true
): Stands {
  const own = new Set(numbers)
  const orders = studyOrders(
    numbers.flatMap(id => {
      const bill = bills.get(id)
      return bill ? [bill] : []
    })
  )
  // Where the record sends each number on to: by its own words, or by those
  // of the conference committee's report on it.
  const onward = new Map<string, string[]>()
  const send = (from: string, to: string) => {
    if (from !== to && own.has(from) && own.has(to))
      onward.set(from, [...(onward.get(from) ?? []), to])
  }
  for (const id of numbers) {
    const bill = bills.get(id)
    if (!bill) continue
    for (const link of onwardLinks(bill)) send(id, link.to)
    for (const link of lineageLinks(bill))
      if (link.kind === "lineage" && reportsOn(link.action)) send(link.to, id)
  }

  const actionsOf = (id: string) => bills.get(id)?.actions ?? []
  const ownEnd = (id: string): SetAside | null => {
    const last = lastDone(actionsOf(id))
    // Sent to a study order under its number alone.
    const [, chamber, number] =
      /^accompanied ([HS])\.?\s?(\d+)$/i.exec(last?.trim() ?? "") ?? []
    return orders.has(`${chamber}${number}`) ? "study" : setAsideBy(last)
  }
  const known = new Map<string, SetAside | null>()
  const endOf = (id: string, seen: string[] = []): SetAside | null => {
    const before = known.get(id)
    if (before !== undefined) return before
    let end = ownEnd(id)
    // Replaced by numbers that are all set aside.
    const to = (onward.get(id) ?? []).filter(next => !seen.includes(next))
    if (!end && to.length > 0 && !movedSince(id)) {
      const ends = to.map(next => endOf(next, [...seen, id]))
      if (ends.every(e => e !== null)) end = ends[0]
    }
    if (seen.length === 0) known.set(id, end)
    return end
  }
  /** Whether a bill went further itself after it was sent on to another. */
  const movedSince = (id: string) => {
    const bill = bills.get(id)
    if (!bill) return false
    const sent = onwardLinks(bill).flatMap(link =>
      link.kind === "lineage" ? [link.action] : []
    )
    const said = bill.actions.map(a => a.trim().replace(/\s+/g, " "))
    const at = Math.max(-1, ...sent.map(action => said.lastIndexOf(action)))
    return stageOf([asSteps(bill, at + 1)], false) !== "filed"
  }

  const live: string[] = []
  const aside: AsideNumber[] = []
  for (const id of numbers) {
    const end = endOf(id)
    if (end) aside.push(ownEnd(id) ? { id, end } : { id, end, replaced: true })
    else live.push(id)
  }

  const standing = live.length > 0 ? live : numbers
  const inStanding = new Set(standing)
  // A number takes with it what the numbers sent on to it had reached.
  const reachOf = (id: string) => {
    const from = [id]
    for (let i = 0; i < from.length; i++)
      for (const [before, to] of onward)
        if (
          to.includes(from[i]) &&
          inStanding.has(before) &&
          !from.includes(before)
        )
          from.push(before)
    return STAGES.indexOf(
      stageOf(
        from.map(n => asSteps(bills.get(n))),
        from.some(heard)
      )
    )
  }
  const leadsTo = (id: string) => {
    const found = new Set<string>()
    const next = [id]
    for (let at = next.pop(); at !== undefined; at = next.pop())
      for (const to of onward.get(at) ?? [])
        if (inStanding.has(to) && !found.has(to)) {
          found.add(to)
          next.push(to)
        }
    return found
  }
  // Sent on for good. The chambers' texts of one bill can name each other
  // ("Text of an amendment, see S3166", "See H5175"): neither has left it.
  const sentOn = (id: string) =>
    [...leadsTo(id)].some(to => to !== id && !leadsTo(to).has(id))
  const ends = standing.filter(id => !sentOn(id))
  const dateOf = (id: string) => bills.get(id)?.lastDate ?? ""
  const ownReach = (id: string) =>
    STAGES.indexOf(stageOf([asSteps(bills.get(id))], heard(id)))
  /** How much further `b` is than `a`: with what led to each or, where two
   * numbers lead to each other, by themselves. */
  const further = (a: string, b: string) =>
    reachOf(b) - reachOf(a) || ownReach(b) - ownReach(a)
  // The furthest along, then the latest date and, among equals, the number
  // the record reached last. Where all are set aside, the last one acted on.
  const carriedBy = (ends.length > 0 ? ends : standing).reduce((a, b) => {
    const by = live.length > 0 ? further(a, b) : 0
    return by > 0 || (by === 0 && dateOf(b) >= dateOf(a)) ? b : a
  })
  return {
    carriedBy,
    end: live.length > 0 ? null : aside.find(({ id }) => id === carriedBy)!.end,
    live,
    aside,
    stage: stageOf(
      standing.map(id => asSteps(bills.get(id))),
      standing.some(heard)
    )
  }
}

const asSteps = (bill: ThreadBill | undefined, from = 0) =>
  (bill?.actions ?? []).slice(from).map((action, i) => ({
    action,
    branch: bill?.branches?.[from + i] ?? ""
  }))
