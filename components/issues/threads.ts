import {
  followLineage,
  reportsOn,
  sendsOn,
  ThreadBill,
  ThreadLink
} from "../../functions/src/shared"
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
 *   draft of S29, S33 and S45", "Reprinted, as amended, see S2619"), or as
 *   the report of its conference committee ("Reported by H5350");
 * - title: two bills on the agenda filed under the same title, most often a
 *   House bill and its Senate companion (grouping.ts).
 *
 * Bills joined by either, directly or through other bills, are one thread.
 * A thread has no name of its own: it shows the title of the bill that
 * carries it now. What a thread is about, and whether two threads belong
 * together, is not read here: that takes judgment the record doesn't hold.
 */

// Lineage itself is read in functions/src/shared/lineage.ts, where the
// server's daily job for followers reads it too.
export {
  laterNumbers,
  lineageLinks,
  lineageReach,
  lineageRefs,
  sendsOn,
  studyOrderRefs,
  studyOrders,
  unknownRefs
} from "../../functions/src/shared"
export type { ThreadBill, ThreadLink }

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
  const { links, reached } = followLineage(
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
    // A conference committee's report carries the bill it settles.
    for (const link of thread.links)
      if (link.kind === "lineage" && reportsOn(link.action)) sentOn.add(link.to)
    const ends = members.filter(id => !sentOn.has(id))
    const date = (id: string) => bills.get(id)?.lastDate ?? ""
    // The latest date wins; among equals, the bill the record reached last.
    thread.carriedBy = (ends.length > 0 ? ends : members).reduce((a, b) =>
      date(b) >= date(a) ? b : a
    )
  }

  return [...threads.values()].filter(t => t.heard.length > 0)
}
