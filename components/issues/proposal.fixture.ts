import type { BillFate } from "./fates"
import type { Proposal } from "./proposals"

/** A proposal as a list has it, for tests: the bills it has stand where it
 * does, unless `bills` says otherwise. */
export function aProposal({
  bills,
  ...over
}: Partial<Omit<Proposal, "bills">> & {
  id: string
  bills?: (Partial<BillFate> & { id: string })[]
}): Proposal {
  const { stage = "hearing", end = null, numbers = [over.id] } = over
  const standing = { stage, end, went: [] }
  return {
    hearingId: 1,
    billId: numbers[0],
    title: `An Act on ${over.id}`,
    earlier: [],
    hearings: [1],
    local: false,
    last: "",
    testimony: 0,
    cosigns: 0,
    ...over,
    numbers,
    stage,
    end,
    bills: (bills ?? numbers.map(id => ({ id }))).map(bill => ({
      ...standing,
      ...bill
    }))
  }
}
