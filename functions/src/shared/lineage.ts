import type { BallotRecord } from "./initiativePetition"

/**
 * Lineage: how the legislature's own record passes one proposal from a bill
 * number to another. An action in a bill's history names another bill as its
 * new draft, its substitute, the bill it accompanied or the text it became
 * ("Accompanied a new draft, see H4746", "Accompanied S43", "New draft of
 * S29, S33 and S45", "Reprinted, as amended, see S2619").
 *
 * The issue pages join bills into threads by it (components/issues/
 * threads.ts), and the daily job follows it for the followers of proposals
 * and hearings (functions/src/subIssues), so it is read here once for both.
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
  /** Co-signs of that testimony, counted apart. */
  cosigns?: number
  /** The city or town the Legislature lists the bill under, for a bill about
   * one place; none for any other bill, or where it was not read. */
  city?: string | null
  /** The code of the committee that has the bill now, where read and where
   * one does. */
  committee?: string | null
  /** For an initiative petition, the record of its ballot question, where
   * read and where MAPLE has one. */
  ballot?: BallotRecord | null
}

/** Why two bills are in one thread. A lineage link quotes the action that
 * makes it, as the bill `from` has it. */
export type ThreadLink =
  | { kind: "lineage"; from: string; to: string; action: string }
  | { kind: "title"; from: string; to: string }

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

/** The links that send a bill on to another number: where its proposal
 * went, and not the bills it came from or took in. */
export const onwardLinks = (bill: ThreadBill): ThreadLink[] =>
  lineageLinks(bill).filter(
    link => link.kind === "lineage" && sendsOn(link.action)
  )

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
 * bills to fetch when following lineage forward. `linksOf` is the links to
 * follow: every one, or those that send a bill on (onwardLinks). */
export function unknownRefs(
  known: Map<string, ThreadBill>,
  linksOf = lineageLinks
): string[] {
  const orders = studyOrders(known.values())
  const refs = new Set<string>()
  for (const bill of known.values()) {
    if (orders.has(bill.id)) continue
    for (const link of linksOf(bill)) {
      if (!known.has(link.to) && !orders.has(link.to)) refs.add(link.to)
    }
  }
  return [...refs]
}

/** Lineage followed outward from the heard bills, through every bill at hand
 * that it reaches. */
export function followLineage(heard: string[], bills: Map<string, ThreadBill>) {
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
 * asked of every bill of a session. `linksOf` is the links to follow: every
 * one, or those that send a bill on (onwardLinks), which lead only to the
 * numbers that carry the bill's proposal forward.
 */
export function lineageReach(
  bills: Map<string, ThreadBill>,
  linksOf = lineageLinks
) {
  const orders = studyOrders(bills.values())
  const next = new Map<string, string[]>()
  const nextOf = (id: string) => {
    let to = next.get(id)
    if (!to) {
      const bill = bills.get(id)
      to =
        bill && !orders.has(id)
          ? linksOf(bill)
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
  return [...followLineage(heard, bills).reached].filter(id => !own.has(id))
}
