import { partition } from "lodash"
import { loadDoc } from "../db/common"
import type { ThreadRef } from "../shared/FollowingQueries"
import { agendaBills } from "./grouping"
import { readTitled, readWithLater } from "./histories"
import type { HearingDoc } from "./load"
import { listProposals, Proposal, wasHeard } from "./proposals"
import { Stage, stageOf, STAGES } from "./stage"
import type { ThreadBill } from "./threads"

/**
 * The proposal a bill is one number of, and where it is now, for pages that
 * have the bill and not the proposal: the bill's own page, a reader's list of
 * what they follow, and the last step of testifying.
 *
 * It is worked out as the proposal's own page works it out (threads.ts, from
 * everything its hearing heard and the bills under its title that no hearing
 * did), so the two agree on the bill that carries the proposal now and how far
 * it got.
 */
export type ProposalNow = Pick<
  Proposal,
  "id" | "billId" | "title" | "numbers" | "stage" | "end"
> & {
  court: number
  hearingId: number
  /** The day of the latest action on the bill that carries it, as the
   * Legislature records it; "" where none is dated. */
  last: string
  /** Whether the proposal is somewhere else than the bill it was asked by:
   * under a later number, or further along under another. */
  moved: boolean
}

/** How far a bill got by its own record alone. */
const ownStage = (bill: ThreadBill | undefined): Stage =>
  stageOf([
    (bill?.actions ?? []).map((action, i) => ({
      action,
      branch: bill?.branches?.[i] ?? ""
    }))
  ])

/**
 * Whether the proposal has left the bill behind. A number the proposal moved
 * to always counts. Two bills heard under one title, a House bill and its
 * Senate companion, are both the proposal until one of them gets further, so
 * the other counts only once it has, or once this one was set aside. A bill that became law is where its
 * proposal ended, whatever was filed after it. A number MAPLE has no copy of
 * has no page to send a reader to.
 */
export function movedOn(
  {
    billId: carrier,
    numbers,
    aside = []
  }: Pick<Proposal, "billId" | "numbers" | "aside">,
  asked: string,
  heard: readonly string[],
  bills: Map<string, ThreadBill>
): boolean {
  if (carrier === asked || !numbers.includes(asked)) return false
  const own = ownStage(bills.get(asked))
  if (own === "law") return false
  // Set aside, and its proposal is not.
  if (aside.some(({ id }) => id === asked)) return bills.has(carrier)
  if (!heard.includes(carrier)) return bills.has(carrier)
  return STAGES.indexOf(ownStage(bills.get(carrier))) > STAGES.indexOf(own)
}

/**
 * Reads the proposal a bill is a number of from the hearing it was heard at.
 * `asked` is any of its numbers. Null where MAPLE has no record of the
 * hearing, or nothing it heard leads to the bill.
 */
export async function readProposalNow(
  court: number,
  hearingId: number,
  asked: string
): Promise<ProposalNow | null> {
  const doc = (await loadDoc(`events/hearing-${hearingId}`)) as
    | HearingDoc
    | undefined
  const billIds = agendaBills(doc?.content?.HearingAgendas).map(b => b.id)
  if (billIds.length === 0) return null
  const bills = await readWithLater(court, billIds)
  const find = (inCommittee: string[] = [], elsewhere: string[] = []) =>
    listProposals(
      [
        {
          id: hearingId,
          startsAt: doc?.startsAt?.toMillis() ?? 0,
          committee: null,
          committeeCode: null,
          label: "",
          billIds
        }
      ],
      bills,
      { inCommittee, elsewhere }
    ).find(p => p.numbers.includes(asked))
  let proposal = find()
  if (!proposal) return null
  // One that can't be asked for leaves what the hearing's bills say.
  const titled = await readTitled(court, proposal.title).catch(
    () => new Map<string, ThreadBill>()
  )
  const others = [...titled.values()].filter(bill => !bills.has(bill.id))
  if (others.length > 0) {
    // A companion heard on another day has its own later numbers.
    const known = await readWithLater(
      court,
      [],
      new Map([...bills, ...others.map(bill => [bill.id, bill] as const)])
    )
    known.forEach((bill, id) => bills.set(id, bill))
    const [unheard, heard] = partition(others, b => !wasHeard(b.actions))
    proposal =
      find(
        unheard.map(b => b.id),
        heard.map(b => b.id)
      ) ?? proposal
  }
  const { id, billId, title, numbers, stage, end, last } = proposal
  return {
    court,
    hearingId,
    id,
    billId,
    title,
    numbers,
    stage,
    end,
    last,
    moved: movedOn(proposal, asked, billIds, bills)
  }
}

/** The proposal as following it needs it. */
export const threadRefOf = (
  proposal: ProposalNow,
  issueId: string
): ThreadRef => ({
  court: proposal.court,
  issueId,
  hearingId: proposal.hearingId,
  billId: proposal.id,
  title: proposal.title,
  billIds: proposal.numbers
})
