/** How two texts are alike (match.ts has the rule). */
export type MatchKind = "shares" | "similar"

/** What a person said of a match, and when: "2026-12-30". */
export type Check = { holds: boolean; by: string; on: string }

/** What became of a match's section in the text both branches agreed to. */
export type InFinal = {
  bill: string
  /** Its section there; null where nothing there is like it. */
  section: string | null
  result: "same" | "changed" | "leftOut"
}

/** One place in a bigger bill that is like one section of a proposal's bill. */
export type MatchPlace = {
  kind: MatchKind
  /** The proposal's bill that was compared, and its section ("" for a bill
   * with no numbered sections). */
  bill: string
  section: string
  /** The version of the bigger bill, and its section. */
  version: string
  bigSection: string
  /** The section of the General Laws both change: "40R:9". */
  law: string | null
  /** The longest run of words they share, as the bigger bill has it. */
  passage: string
  /** How the two are alike, or differ, where the passage does not tell. */
  note?: string
  /** Whether a person asked for it. The comparison did not find these: they
   * do much the same in words that are mostly their own. */
  added?: true
  final: InFinal | null
  /** Null until a person has compared the two. Never filled in by AI. */
  checked: Check | null
}

/** A proposal that may be in a bigger bill. */
export type BiggerMatch = {
  /** Its number on the review page. Numbers are not used again. */
  number: number
  /** Any bill number of the proposal, by which its page finds this. */
  proposal: string
  /** The bill of the proposal that `asBill` tells of, one of those the
   * places compare. */
  summarizes: string
  /** What it would do as that bill, and in each version of the bigger one.
   * Written by AI from the two texts. */
  asBill: string
  /** Where another bill carried the proposal when this was written: how its
   * terms differ from those told of here. */
  now?: { bill: string; differs: string }
  inBigger: { House?: string; Senate?: string; final?: string }
  places: MatchPlace[]
}

/** One thing a bigger bill would do about an issue, for the page of the two.
 * Written by AI from the bill's text. */
export type BiggerChange = {
  /** What it is about, in a few words. */
  title: string
  /** The matches it goes with, by number, where its sections don't tell: one
   * section can make two changes. */
  matches?: number[]
  /** What each version says of it, with its sections; absent where a version
   * has nothing on it. `final` is the text both branches agreed to. */
  House?: { sections: string[]; says: string }
  Senate?: { sections: string[]; says: string }
  final?: { sections: string[]; says: string }
}

export type BiggerBill = {
  court: number
  /** Its place in the address of its pages. */
  key: string
  /** What readers call it, after "the": "economic development bill". */
  name: string
  versions: { branch: "House" | "Senate"; bill: string }[]
  /** The text both branches agreed to and sent to the Governor; null until
   * there is one. */
  final: string | null
  /** The day the final text was compared, "2027-01-08", from which followers
   * are told what became of their proposal. */
  compared: string | null
  matches: BiggerMatch[]
  /** Pairs a person might expect here that the comparison did not match, with
   * why, for the review page. They share its numbers. */
  lookedAt: {
    number: number
    proposal: string
    version: string
    bigSection: string
    why: string
  }[]
  /** What it would do about each issue that has been read for, by the issue's
   * key. `whole` where every change on the issue is listed, whether or not it
   * is like a proposal. */
  issues: Partial<Record<string, { whole: boolean; changes: BiggerChange[] }>>
}
