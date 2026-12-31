import { chunk } from "lodash"
import { db } from "../firebase"
import { addProposals, nextToRead, STEPS_TO_READ, ThreadBill } from "../shared"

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
      { fieldMask: ["content.Title", "history", "proposal"] }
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
        dates: history.map(line => line.Date ?? null),
        lastDate: history[history.length - 1]?.Date ?? null,
        proposal: doc.get("proposal") ?? null
      })
    })
  }
  await addProposals(court, bills.values())
  return bills
}

/** Some bills with the rest of their proposals and every version before and
 * after them, read a step at a time, as the pages read them
 * (components/issues/histories.ts). */
export const readWithLater = async (court: number, ids: string[]) => {
  const known = await readBills(court, ids)
  const tried = new Set(ids)
  for (let step = 0; step < STEPS_TO_READ; step++) {
    const next = nextToRead(known).filter(id => !tried.has(id))
    if (next.length === 0) break
    next.forEach(id => tried.add(id))
    for (const [id, bill] of await readBills(court, next)) known.set(id, bill)
  }
  return known
}
