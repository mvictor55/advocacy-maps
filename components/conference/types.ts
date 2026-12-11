import type { Branch } from "../../functions/src/common"
import { conferenceName, isSitting } from "../../functions/src/shared"
import type {
  ConferenceAddressedBy,
  ConferenceOutcome,
  ConferenceStatus
} from "../../functions/src/conferences/types"
import type { EventSummary } from "../db/events"
import { flags } from "../featureFlags"

/** The chambers in the order every view shows them: Senate first. */
export const CHAMBERS = ["Senate", "House"] as const

/** A conference as the page and the rail show it: the fields the detail
 * page reads, serialisable as props. */
export type ConferenceSummary = {
  id: string
  court: number
  name: string | null
  title: string
  senateBillId: string
  houseBillId: string
  /** The bill testimony on the conference is filed against. */
  canonicalBillId: string
  status: ConferenceStatus
  /** False where we haven't written the conference up yet. */
  covered: boolean
  /** The conference report's bill, once one is filed. */
  reportBillId: string | null
  /** How many conferees each chamber appointed, from the appointment rather
   * than the members we could resolve. */
  confereeCounts: { senate: number; house: number }
  /** When the analysis was last checked against the bill texts
   * ("2026-11-18"), or null where it doesn't say. */
  analysisUpdatedAt: string | null
}

/** A conferee with the member document resolved and their seat on the map
 * found, or null where the map has no cell for their district. */
export type ConfereeView = {
  memberCode: string
  branch: Branch
  chair: boolean
  name: string
  party: string
  district: string
  seat: string | null
}

/** The key a conferee answers to on the map, the lists and the table: their
 * seat, or their member code where the map has no cell for them. */
export const personKey = (c: ConfereeView) => c.seat ?? c.memberCode

/** A linked hearing, without its videos. */
export type HearingView = Pick<EventSummary, "id" | "eventId" | "startsAt">

/** One point the chambers disagree on; a chamber's text is null where its
 * bill has nothing on it. Once a report is filed, how the law resolved it. */
export type DifferenceView = {
  heading: string
  senate: string | null
  house: string | null
  notes: Record<string, string[]>
  outcome: ConferenceOutcome | null
  edited: string | null
  addressedBy: ConferenceAddressedBy | null
  resolution: string | null
  law: string | null
  why: string | null
}

/** One point where the two texts match. */
export type SimilarityView = {
  heading: string
  body: string
}

/** Where a row stands between the two versions: in both with the same text or
 * amount, in both but different, or in one version only. */
export type MoneyBillStatus = "same" | "differs" | "houseOnly" | "senateOnly"

/** One line item or bond authorization; an amount is null where that
 * version doesn't fund it. */
export type MoneyBillLineItem = {
  id: string
  title: string
  house: number | null
  senate: number | null
  note: string | null
}

/** One earmark inside a line item, matched across the versions by recipient
 * and project. */
export type MoneyBillEarmark = {
  recipient: string
  project: string
  house: number | null
  senate: number | null
}

/** One change in law, matched across the versions by the section it amends;
 * a section number is null where that version doesn't have the change. */
export type MoneyBillPolicyRow = {
  id: string
  title: string
  cite: string
  house: string | null
  senate: string | null
  status: MoneyBillStatus
}

/** The changes in law that amend one chapter, under the chapter's title. */
export type MoneyBillPolicyGroup = {
  heading: string
  note: string | null
  rows: MoneyBillPolicyRow[]
}

/** How an earlier money bill's conference settled its line items, from that
 * conference's Joint Rule 11A report. */
export type MoneyBillSettledExample = {
  report: string
  house: string
  senate: string
  filed: string
  listed: number
  disputed: number
  neitherAmount: number
  earmarkAccounts: number
  earmarkAccountsCombined: number
  sameAmount: number
  sameAmountChanged: number
}

/** A budget or bond bill in conference, row by row: every line item and
 * every change in law the two versions make, at the same depth. */
export type MoneyBillView = {
  /** When the rows were read from the bill texts ("2026-12-11"). */
  readOn: string
  /** True while the policy rows are a sample rather than the whole bill. */
  sample: boolean
  lineItems: MoneyBillLineItem[]
  earmarks: { lineItem: string; rows: MoneyBillEarmark[] } | null
  settledExample: MoneyBillSettledExample | null
  policyGroups: MoneyBillPolicyGroup[]
}

export type ConferencePageProps = {
  conference: ConferenceSummary
  conferences: ConferenceSummary[]
  conferees: ConfereeView[]
  hearings: HearingView[]
  /** What the bill is, in markdown; null where none is written. */
  gist: string | null
  differences: DifferenceView[]
  similarities: SimilarityView[]
  /** Published input on the conference, as the testimony triggers count it. */
  testimonyCount: number
  /** The bill row by row, for a budget or bond bill that has a money-bill
   * file; null for every other conference. */
  moneyBill: MoneyBillView | null
}

/** The index: every conference, active first, with its conferees by
 * conference id. */
export type ConferenceIndexProps = {
  conferences: ConferenceSummary[]
  conferees: Record<string, ConfereeView[]>
}

/** The short name where there is one, else the act title. */
export { conferenceName }

type Named = { name?: string | null; title: string }

/** Whether the site shows a conference: one still sitting always, one no
 * longer taking input only behind the closedConferences flag. */
export const isShown = (c: Pick<ConferenceSummary, "status">) =>
  isSitting(c) || flags().closedConferences

/** Alphabetical by the name a conference goes by. */
export const byName = (a: Named, b: Named) =>
  conferenceName(a).localeCompare(conferenceName(b))

/** The ordering the rail uses: still sitting first, then finished. */
export const byActivity = (a: ConferenceSummary, b: ConferenceSummary) =>
  Number(isSitting(b)) - Number(isSitting(a)) || byName(a, b)

/** The conference the landing's button opens. */
export type ConferenceLanding = Pick<ConferenceSummary, "court" | "id">
