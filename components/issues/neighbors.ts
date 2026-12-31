import type { IssueKey } from "../getStarted/issues"
import { sortedByNumber, ThreadBill } from "../../functions/src/shared"
import type { PartId } from "./address"
import type { BillFate } from "./fates"
import { readHistories } from "./histories"
import { listProposals } from "./proposals"

/** Another proposal of the same sub-issue, as a proposal's page links to
 * it. */
export type Neighbor = {
  id: string
  title: string
  bills: BillFate[]
}

/** Few enough to read in one request. */
const READ = 200

/**
 * The proposals of a sub-issue furthest along, but for those of some bills.
 * They are found on the lists of sorted bills, so a page that is about one
 * proposal does not read its whole issue. A bill a new draft replaced is left
 * out, since the draft is on the same list.
 */
export async function readNeighbors(
  court: number,
  { issue, id: part }: { issue: IssueKey; id: PartId },
  but: readonly string[],
  count: number
): Promise<Neighbor[]> {
  if (!part) return []
  const { places } = await sortedByNumber(court)
  const own = [...places].flatMap(([id, all]) =>
    all.some(place => place.issue === issue && place.part === part) &&
    !but.includes(id)
      ? [id]
      : []
  )
  if (own.length === 0) return []
  // The latest numbers first: a new draft's is higher than any it replaced.
  const asked = own
    .sort((a, b) => Number(b.slice(1)) - Number(a.slice(1)))
    .slice(0, READ)
  const bills = new Map<string, ThreadBill>(await readHistories(court, asked))
  return listProposals([], bills, { others: [...bills.keys()] })
    .filter(({ numbers }) => !numbers.some(id => but.includes(id)))
    .map(proposal => ({
      ...proposal,
      bills: proposal.bills.filter(({ id }) => bills.has(id))
    }))
    .filter(
      ({ bills }) =>
        bills.length > 0 && !bills.every(({ went }) => went.length > 0)
    )
    .slice(0, count)
    .map(({ id, title, bills }) => ({ id, title, bills }))
}
