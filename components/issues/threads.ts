import { groupByTitle } from "./grouping"

/**
 * Threads: the bills on one hearing's agenda that carry the same policy,
 * with the later bill numbers the policy moved to.
 *
 * A thread is read from the legislature's own record and nothing else:
 *
 * - lineage: an action in a bill's history that names another bill as its
 *   new draft, its substitute, the bill it accompanied or the text it
 *   became ("Accompanied a new draft, see H4746", "Accompanied S43", "New
 *   draft of S29, S33 and S45", "Reprinted, as amended, see S2619");
 * - title: two bills on the agenda filed under the same title, most often a
 *   House bill and its Senate companion (grouping.ts).
 *
 * Bills joined by either, directly or through other bills, are one thread.
 * A thread has no name of its own: it shows the title of the bill that
 * carries it now. What a thread is about, and whether two threads belong
 * together, is not read here: that takes judgment the record doesn't hold.
 */

/** A bill as the reader needs it: its id, its title, and the legislature's
 * actions on it, oldest first. */
export type ThreadBill = {
  id: string
  title: string
  actions: string[]
  /** The date of its latest action, to tell which bill is furthest along. */
  lastDate?: string | null
  /** The branch that took each action ("House", "Senate", "Joint"), where
   * the reader has them: what tells one chamber's vote from the other's
   * (stage.ts). */
  branches?: string[]
  /** How many pieces of testimony on MAPLE the bill has, where read. */
  testimony?: number
  /** The city or town the Legislature lists the bill under, for a bill about
   * one place; none for any other bill, or where it was not read. */
  city?: string | null
  /** The code of the committee that has the bill now, where read and where
   * one does. */
  committee?: string | null
}

/** Why two bills are in one thread. A lineage link quotes the action that
 * makes it, as the bill `from` has it. */
export type ThreadLink =
  | { kind: "lineage"; from: string; to: string; action: string }
  | { kind: "title"; from: string; to: string }

export type Thread = {
  /** The agenda's bills in the thread, in the agenda's order. */
  heard: string[]
  /** Bill numbers the thread moved to that were not on the agenda, in the
   * order the record leads to them. */
  later: string[]
  /** The bill that carries the thread now: one no action sends on to
   * another, and of those the one acted on most recently. */
  carriedBy: string
  links: ThreadLink[]
}

/**
 * Actions that name another bill without making it the same policy. A study
 * order gathers unrelated bills a committee set aside, so the bills in one
 * are not a thread. A bill "reported on a part of" a larger one shares only
 * that larger bill with its siblings. The rest point at reports, messages,
 * hearings and votes.
 */
const NOT_LINEAGE =
  /study order|for (the )?(majority|minority) report|for message|reported on (a part|the residue) of|hearing|roll call|yea and nay/i

/** The wordings that pass a policy from one bill number to another. */
const LINEAGE = [
  /^accompanied (by )?[HS]\.?\s?\d/i,
  /new draft/i,
  /substitut/i,
  /reprinted|published as amended/i,
  /consolidated with/i,
  /^also based on/i,
  /text of/i,
  /^see [HS]\.?\s?\d+$/i
]

const BILL_NUMBER = /\b([HS])\.?\s?(\d+)\b/g

/**
 * The bills a lineage action names, as bill ids ("H4746"). Empty for an
 * action that names none, or that names a bill for another reason.
 */
export function lineageRefs(action: string): string[] {
  const text = action.trim()
  if (NOT_LINEAGE.test(text) || !LINEAGE.some(l => l.test(text))) return []
  return Array.from(
    new Set(Array.from(text.matchAll(BILL_NUMBER), m => `${m[1]}${m[2]}`))
  )
}

/** Whether a lineage action sends its bill on to the bills it names ("see
 * S2608", "Accompanied S43") rather than naming where it came from ("New
 * draft of S29", "Accompanied by S36"). */
export const sendsOn = (action: string) =>
  /\bsee\b/i.test(action) || /^accompanied [HS]\.?\s?\d/i.test(action.trim())

/** Every lineage link a bill's actions make, in the order it took them. */
export function lineageLinks(bill: ThreadBill): ThreadLink[] {
  return bill.actions.flatMap(action =>
    lineageRefs(action)
      .filter(to => to !== bill.id)
      .map(
        (to): ThreadLink => ({
          kind: "lineage",
          from: bill.id,
          to,
          action: action.trim().replace(/\s+/g, " ")
        })
      )
  )
}

/** A study order as its own record titles it: "Study Order", or an order
 * "authorizing the joint committee on … to make an investigation and study".
 * A resolve "providing for an investigation and study" is a bill like any
 * other. */
const STUDY_ORDER_TITLE =
  /^study order$|authorizing the (joint )?committees? on .+ to make an investigation and study/i

/**
 * The study orders among the bills at hand, and those they name: a bill
 * another's record sends to "a study order", or one titled as a study order.
 *
 * A study order's own record names every bill it gathered in the words
 * lineage uses ("Accompanied by H1581"), and a bill sent to one sometimes
 * names it that way too. Followed, one study order would join every bill its
 * committee set aside, so wherever lineage is followed a study order is
 * neither reached nor followed.
 */
export function studyOrders(bills: Iterable<ThreadBill>): Set<string> {
  const orders = new Set<string>()
  for (const bill of bills) {
    if (STUDY_ORDER_TITLE.test(bill.title.trim())) orders.add(bill.id)
    for (const action of bill.actions) {
      if (!/study order/i.test(action)) continue
      for (const m of action.matchAll(BILL_NUMBER)) {
        if (`${m[1]}${m[2]}` !== bill.id) orders.add(`${m[1]}${m[2]}`)
      }
    }
  }
  return orders
}

/** The study orders a line of a bill's history sends it to: the bill
 * numbers a line about a study order names. */
export const studyOrderRefs = (action: string): string[] =>
  /study order/i.test(action)
    ? Array.from(action.matchAll(BILL_NUMBER), m => `${m[1]}${m[2]}`)
    : []

/** The bills not yet known that the known bills' lineage names: the next
 * bills to fetch when following lineage forward. */
export function unknownRefs(known: Map<string, ThreadBill>): string[] {
  const orders = studyOrders(known.values())
  const refs = new Set<string>()
  for (const bill of known.values()) {
    if (orders.has(bill.id)) continue
    for (const link of lineageLinks(bill)) {
      if (!known.has(link.to) && !orders.has(link.to)) refs.add(link.to)
    }
  }
  return [...refs]
}

/** Lineage followed outward from the heard bills, through every bill at hand
 * that it reaches. */
function follow(heard: string[], bills: Map<string, ThreadBill>) {
  const orders = studyOrders(bills.values())
  const links: ThreadLink[] = []
  const reached = new Set(heard)
  const queue = [...heard]
  for (let next = 0; next < queue.length; next++) {
    const bill = bills.get(queue[next])
    if (!bill || orders.has(bill.id)) continue
    for (const link of lineageLinks(bill)) {
      if (orders.has(link.to)) continue
      links.push(link)
      if (!reached.has(link.to)) {
        reached.add(link.to)
        queue.push(link.to)
      }
    }
  }
  return { links, reached }
}

/**
 * A bill's own lineage: the bill, then the bill numbers its record leads to
 * through the bills at hand. The study orders are found once, so this can be
 * asked of every bill of a session.
 */
export function lineageReach(bills: Map<string, ThreadBill>) {
  const orders = studyOrders(bills.values())
  const next = new Map<string, string[]>()
  const nextOf = (id: string) => {
    let to = next.get(id)
    if (!to) {
      const bill = bills.get(id)
      to =
        bill && !orders.has(id)
          ? lineageLinks(bill)
              .map(link => link.to)
              .filter(id => !orders.has(id))
          : []
      next.set(id, to)
    }
    return to
  }
  return (id: string): string[] => {
    const reached = [id]
    const seen = new Set(reached)
    for (let at = 0; at < reached.length; at++) {
      for (const to of nextOf(reached[at])) {
        if (seen.has(to)) continue
        seen.add(to)
        reached.push(to)
      }
    }
    return reached
  }
}

/**
 * The bill numbers the heard bills' lineage leads to that are not among
 * them, in the order the record leads to them. `bills` holds the heard bills
 * and any further bills the caller fetched by following lineage; a bill
 * named but not fetched is still counted, by number alone.
 */
export function laterNumbers(
  heard: string[],
  bills: Map<string, ThreadBill>
): string[] {
  const own = new Set(heard)
  return [...follow(heard, bills).reached].filter(id => !own.has(id))
}

/**
 * The threads on a hearing's agenda.
 *
 * `heard` is the agenda's bills in the agenda's order. `others` holds any
 * further bills the caller fetched by following lineage (unknownRefs); a
 * bill named by lineage but not fetched still joins its thread, by number
 * alone. Every heard bill is in exactly one thread, alone where nothing
 * joins it to another. Threads keep the order of their first heard bill.
 */
export function deriveThreads(
  heard: ThreadBill[],
  others: ThreadBill[] = []
): Thread[] {
  const bills = new Map<string, ThreadBill>()
  for (const bill of [...heard, ...others])
    if (!bills.has(bill.id)) bills.set(bill.id, bill)
  const heardIds = new Set(heard.map(b => b.id))

  // The links: lineage outward from the heard bills, through the fetched
  // bills each one reaches, then titles among the heard bills. A fetched
  // bill no heard bill reaches is left out.
  const { links, reached } = follow(
    heard.map(b => b.id),
    bills
  )
  for (const group of groupByTitle(heard)) {
    for (let i = 1; i < group.bills.length; i++) {
      links.push({
        kind: "title",
        from: group.bills[0].id,
        to: group.bills[i].id
      })
    }
  }

  // Bills joined by any chain of links are one thread.
  const parent = new Map<string, string>()
  const find = (id: string): string => {
    const up = parent.get(id) ?? id
    if (up === id) return id
    const root = find(up)
    parent.set(id, root)
    return root
  }
  for (const link of links) parent.set(find(link.from), find(link.to))

  const order = [...reached]
  const threads = new Map<string, Thread>()
  for (const id of order) {
    const root = find(id)
    let thread = threads.get(root)
    if (!thread) {
      thread = { heard: [], later: [], carriedBy: id, links: [] }
      threads.set(root, thread)
    }
    ;(heardIds.has(id) ? thread.heard : thread.later).push(id)
  }
  for (const link of links) threads.get(find(link.from))!.links.push(link)

  for (const thread of threads.values()) {
    const members = [...thread.heard, ...thread.later]
    const inThread = new Set(members)
    const sentOn = new Set(
      thread.links
        .filter(
          l => l.kind === "lineage" && sendsOn(l.action) && inThread.has(l.to)
        )
        .map(l => l.from)
    )
    const ends = members.filter(id => !sentOn.has(id))
    const date = (id: string) => bills.get(id)?.lastDate ?? ""
    // The latest date wins; among equals, the bill the record reached last.
    thread.carriedBy = (ends.length > 0 ? ends : members).reduce((a, b) =>
      date(b) >= date(a) ? b : a
    )
  }

  return [...threads.values()].filter(t => t.heard.length > 0)
}
