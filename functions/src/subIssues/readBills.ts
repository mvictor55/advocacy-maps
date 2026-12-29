import { chunk } from "lodash"
import { db } from "../firebase"
import { onwardLinks, ThreadBill, unknownRefs } from "../shared"

/** How many times lineage is followed on to bills not yet read, as the pages
 * follow it (components/issues/histories.ts). */
const MAX_STEPS = 5

/** A bill's id as MAPLE writes it; anything else is not asked for. */
const BILL_ID = /^[A-Za-z0-9]+$/

/** Bills by id, each with its title and the actions on it. A bill's text is
 * not read. A bill MAPLE has no copy of is left out. */
const readBills = async (court: number, ids: string[]) => {
  const bills = new Map<string, ThreadBill>()
  for (const group of chunk(
    ids.filter(id => BILL_ID.test(id)),
    100
  )) {
    const docs = await db.getAll(
      ...group.map(id => db.doc(`generalCourts/${court}/bills/${id}`)),
      { fieldMask: ["content.Title", "history"] }
    )
    docs.forEach((doc, i) => {
      if (!doc.exists) return
      const history = (doc.get("history") ?? []) as {
        Action?: string
        Branch?: string
        Date?: string | null
      }[]
      bills.set(group[i], {
        id: group[i],
        title: String(doc.get("content.Title") ?? "").trim(),
        actions: history.map(line => line.Action ?? ""),
        branches: history.map(line => line.Branch ?? ""),
        lastDate: history[history.length - 1]?.Date ?? null
      })
    })
  }
  return bills
}

/** Some bills and the bills their records send them on to, read a
 * step at a time. */
export const readWithLater = async (court: number, ids: string[]) => {
  const known = await readBills(court, ids)
  const tried = new Set(ids)
  for (let step = 0; step < MAX_STEPS; step++) {
    const next = unknownRefs(known, onwardLinks).filter(id => !tried.has(id))
    if (next.length === 0) break
    next.forEach(id => tried.add(id))
    for (const [id, bill] of await readBills(court, next)) known.set(id, bill)
  }
  return known
}
