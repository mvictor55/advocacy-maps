/** What a person said of a match, and when: "2027-01-08". */
export type Check = {
  /** A bill of the proposal, and the bill it was matched with. */
  bill: string
  version: string
  holds: boolean
  /** Their sign-in name on GitHub. */
  by: string
  on: string
  why: string
}

/** One text of a bill that carries proposals. */
export type CarrierVersion = {
  bill: string
  /** The chamber whose version it is. */
  branch: "House" | "Senate"
  /** The day it was compared with the session's other bills: nobody is told of
   * a match before then. */
  compared: string
}

/**
 * A bill that carries proposals beside others: a budget, a borrowing bill, an
 * economic development bill, or a large bill on one subject. Whether it is an
 * omnibus proposal doesn't matter here.
 */
export type Carrier = {
  court: number
  /** Its place in the address of its page. It never changes. */
  key: string
  /** What readers call it, with its article, as the alerts say it: "the
   * supplemental budget", "a housing bill". It says what kind of bill it is. */
  name: string
  /** What its page is called, where that says more. */
  title?: string
  versions: CarrierVersion[]
  /** The text both chambers agreed to and sent to the Governor; null until
   * there is one. */
  final: Omit<CarrierVersion, "branch"> | null
  /** The issue it was read for, where every proposal in it on that issue is
   * listed (inside.ts). Without one, its page lists the proposals that were
   * found by comparing texts. */
  readFor: string | null
}

/** A date or an amount that differs: the carrier's, then the proposal's. */
export type CarriedValue = readonly [theirs: string, mine: string]

/** How much of one bill is in another. */
export type Carried = {
  /** A bill of the proposal. */
  bill: string
  /** The carrier's text that has it. */
  version: string
  /** The sections that match: the proposal's own, then the carrier's. "1:4" is
   * section 4 of the law that section 1 writes, and "" a bill with none. */
  sections: readonly (readonly [string, string])[]
  /** How many sections of the proposal's bill count. */
  of: number
  /** What a reader would want to know is different, by AI. Empty where
   * nothing is. */
  differs: string
  /** The dates, amounts, percentages and lengths of time that differ, by fixed
   * rule: the carrier's, then the proposal's. Without those AI's words give. */
  values: readonly CarriedValue[]
  /** Set where AI was asked about one of the sections; the fixed rule settled
   * the rest by itself. */
  byAi?: true
}

/** What one of a carrier's texts has of a proposal inside it. */
export type InsideText = {
  /** Its sections there. "42:3C" is section 3C of the law that section 42
   * writes, or a budget line of section 2. */
  sections: readonly string[]
  /** How it goes about it, in a few sentences, by AI: a row of "Differences
   * across bills". */
  says: string
}

/**
 * A proposal inside an omnibus proposal, read from the carrier's own text.
 *
 * It has a page of its own where no bill is just that proposal: where every
 * bill that carries it holds other proposals too.
 */
export type InsideProposal = {
  /** Its address: /issues/194/proposals/{key}. Once it has a page it never
   * changes, and is never used again. Lower case, so that it can't be taken for
   * a bill's number. */
  key: string
  carrier: string
  name: string
  /** What it would do, by AI. */
  would: string
  /** What each text has of it, by bill: the Governor's, the House's, the
   * Senate's and the final one. Absent where a text has nothing on it. */
  texts: Readonly<Record<string, InsideText>>
  /** The sub-issues it is associated with, chosen by AI from the site's list. */
  subIssues: readonly number[]
  /** The bills that are essentially just this proposal. */
  own: readonly string[]
  /** The bills introduced before that hold it beside other proposals. */
  before: readonly string[]
  /** Whether it has a page under its key. It keeps it, whatever is filed
   * later: a bill of its own joins the page. */
  page: boolean
}
