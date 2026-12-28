import {
  whereAnOrderStands,
  whereItStands,
  Branch,
  StatusKey
} from "components/bill/whereItStands"
import { oneLineActionText } from "components/bill/v2/actionText"
import { todayInMassachusetts } from "components/bill/v2/dates"
import { isBillOrResolve, isOrder } from "components/bill/v2/documentKind"
import { Bill } from "components/db"
import { BILL_PAGE_STATES, BillStatusKey } from "functions/src/shared"

/**
 * The six steps of a bill's tracker on a legislator's profile, read by rule
 * from the Legislature's history lines (components/bill/whereItStands.ts).
 * It is a reading of the record: a bill redrafted under a new number can
 * look stalled here while its new version moves ahead, so the status says
 * so where the history points to the new number.
 */
export const STEPS = [
  "referred",
  "heard",
  "reported",
  "passedFirst",
  "passedSecond",
  "law"
] as const
export type StepKey = (typeof STEPS)[number]

export type BillStage = {
  /** Index into STEPS of the furthest step reached, or -1 for "filed". */
  step: number
  /** The branch the bill started in: names the two floor steps. */
  origin: Branch
  other: Branch
  /** What is true about the bill now, when the history says. */
  status?: StatusKey
  /** For `supersededBy`: the new number. */
  continuedAs?: string
  /** For `sentToStudy`: the study order's number, when the line names it. */
  studyOrder?: string
  /** An order, which one branch adopts: it takes none of the six steps. */
  order?: { adopted: boolean }
  /** The Legislature's name for a document that is not a bill, a resolve or
   * an order ("Amendment"): it takes none of the steps either. */
  recordedAs?: string
  /** Where an initiative petition stands. It goes to the voters, so it takes
   * none of the steps either. No legislator sponsors one, so none is expected
   * here, and the record of its ballot question is not read for it. */
  petition?: BillStatusKey
  latestAction?: { date: string | null; text: string }
}

/** A bill as the tracker reads it. With its type, an order is told apart. */
export type StagedBill = Pick<Bill, "id" | "history"> & {
  content?: Pick<Bill["content"], "LegislationTypeName">
}

/** "2025-09-16" for today in Massachusetts, for comparing history dates. */
export const todayIso = todayInMassachusetts

export function billStage(
  bill: StagedBill,
  today: string = todayIso()
): BillStage {
  const history = bill.history ?? []
  const stands = whereItStands(history, bill.id, { today })
  const has = (k: string) =>
    stands.milestones.some(m => m.key === k && m.reached)

  const reached: boolean[] = [
    has("inCommittee"),
    has("heard"),
    has("reportedOut"),
    has("passedFirst"),
    has("passedSecond"),
    has("law")
  ]
  let step = -1
  reached.forEach((r, i) => {
    if (r) step = i
  })

  const last = history[history.length - 1]
  const type = bill.content?.LegislationTypeName
  const other: Branch = stands.origin === "House" ? "Senate" : "House"
  return {
    step,
    origin: stands.origin,
    other,
    status: stands.status?.key,
    continuedAs:
      stands.status?.key === "supersededBy" ? stands.status.billId : undefined,
    studyOrder:
      stands.status?.key === "sentToStudy" ? stands.status.billId : undefined,
    order: isOrder(type)
      ? { adopted: Boolean(whereAnOrderStands(history).adopted) }
      : undefined,
    // A bill read without its type is taken for a bill, as before.
    recordedAs:
      type && !isOrder(type) && !isBillOrResolve(type) ? type : undefined,
    petition: stands.petition
      ? stands.status
        ? BILL_PAGE_STATES[stands.status.key]
        : has("heard")
        ? "heard"
        : "inCommittee"
      : undefined,
    latestAction: last
      ? { date: last.Date, text: oneLineActionText(last.Action) }
      : undefined
  }
}

/** The latest action's date, for sorting bills by recent activity. */
export function latestActionDate(bill: Pick<Bill, "history">): string {
  const history = bill.history ?? []
  return history[history.length - 1]?.Date ?? ""
}
