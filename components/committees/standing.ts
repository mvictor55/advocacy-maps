import type { BallotRecord, BillStatusKey, Chamber } from "functions/src/shared"
import { BILL_PAGE_STATES, BILL_PAGE_STEPS } from "functions/src/shared"
import type { BillHistory } from "../db"
import { formatBillId } from "../formatting"
import {
  adoptedWords,
  conferenceSince,
  continuesAs,
  lawByVotersWords,
  passedBy,
  recordedAs,
  sentBackAmended,
  stageWords
} from "../bill/statusWords"
import { formatHistoryDate } from "../bill/v2/dates"
import { isBillOrResolve, isOrder } from "../bill/v2/documentKind"
import {
  floorBranch,
  whereAnOrderStands,
  whereItStands
} from "../bill/whereItStands"

/**
 * Where a bill stands, in a word or two short enough to send a thousand of:
 * a kind, and after a colon what it needs saying with. It is what the bill's
 * own page says in its header (useStandsSummary, bill/v2/WhereItStands.tsx),
 * read from the same history by the same rules, and said in the same words
 * (bill/statusWords.ts).
 *
 * "advanced", "passed:House", "continues:H4746", "conference:2026-07-29"
 */
export type Stands = string

export function standsOf(bill: {
  id: string
  type?: string
  history: BillHistory
  /** For an initiative petition: the record of its ballot question, which
   * says more often than its history how the vote came out. */
  ballot?: BallotRecord | null
}): Stands {
  if (isOrder(bill.type))
    return whereAnOrderStands(bill.history).adopted ? "adopted" : "filed"
  // A bill read without its type is taken for a bill.
  if (bill.type && !isBillOrResolve(bill.type)) return `recorded:${bill.type}`
  const { status, furthest, origin, petition } = whereItStands(
    bill.history,
    bill.id,
    { ballot: bill.ballot }
  )
  if (status?.key === "supersededBy" && status.billId)
    return `continues:${status.billId}`
  if (status?.key === "inConference")
    return `conference:${status.date?.slice(0, 10) ?? ""}`
  if (status?.key === "returnedWithAmendment") return "sentBackAmended"
  if (status?.byVoters) return "lawByVoters"
  if (status) return BILL_PAGE_STATES[status.key]
  if (furthest === "passedFirst")
    return `passed:${floorBranch(furthest, origin)}`
  // A petition's own steps (bill/whereItStands.ts): the vote, and no step for
  // reaching its committee.
  if (furthest === "voted") return "toVoters"
  if (petition && furthest === "filed") return "inCommittee"
  return BILL_PAGE_STEPS[furthest]
}

type Translate = (key: string, options?: Record<string, unknown>) => string

export function standsWords(t: Translate, stands: Stands): string {
  const at = stands.indexOf(":")
  const kind = at < 0 ? stands : stands.slice(0, at)
  const what = at < 0 ? "" : stands.slice(at + 1)
  switch (kind) {
    case "adopted":
      return t(adoptedWords)
    case "recorded":
      return recordedAs(t, what)
    case "continues":
      return continuesAs(t, formatBillId(what))
    case "conference":
      return what
        ? conferenceSince(t, formatHistoryDate(what))
        : t(stageWords("conference"))
    case "lawByVoters":
      return t(lawByVotersWords)
    case "sentBackAmended":
      return t(sentBackAmended)
    case "passed":
      return passedBy(t, what as Chamber)
    default:
      return t(stageWords(kind as BillStatusKey))
  }
}
