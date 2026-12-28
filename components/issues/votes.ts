import { rollCallPdfUrl, voteRollCalls } from "../bill/rollCalls"
import type { BillHistory } from "../db/bills"

/**
 * The roll calls the record cites on a thread's bill numbers: the votes on
 * the proposal itself, and on amendments to it, wherever it sat when the
 * chamber voted. A bill's history names each roll call by number and gives
 * the tally (components/bill/rollCalls.ts); how each member voted is in the
 * legislature's own roll call, which is linked, and is not on MAPLE.
 */
export type ThreadVote = {
  /** "senate-197": the chamber and the roll call's number. */
  id: string
  /** The bill whose history cites it. */
  bill: string
  branch: "House" | "Senate"
  number: number
  yeas: number
  nays: number
  /** What the vote was on, in the record's words. */
  question: string
  /** The day, "2026-06-18"; null where the record gives none. */
  date: string | null
  /** The legislature's roll call; null where its address isn't known. */
  url: string | null
  /** Whether the vote was on an amendment rather than on the bill. */
  onAmendment: boolean
}

const AMENDMENT = /amendment/i
/** A vote on the bill whose line also speaks of an amendment ("Passed to be
 * engrossed, as amended"; "concurred in the House amendment"). */
const ON_THE_BILL =
  /passed to be engrossed|enacted|report accepted|concur|ordered to a third reading/i

/** A thread's roll calls, oldest first. One cited on two of its bills is
 * listed once, under the first. */
export function votesOf(
  court: number,
  bills: { id: string; history: BillHistory }[]
): ThreadVote[] {
  const seen = new Set<string>()
  const votes = bills.flatMap(bill =>
    voteRollCalls(bill.history).flatMap((call): ThreadVote[] => {
      if (seen.has(call.id)) return []
      seen.add(call.id)
      return [
        {
          id: call.id,
          bill: bill.id,
          branch: call.branch,
          number: call.number,
          yeas: call.yeas,
          nays: call.nays,
          question: call.question,
          date: /^\d{4}-\d{2}-\d{2}/.exec(call.date ?? "")?.[0] ?? null,
          url: rollCallPdfUrl(court, call),
          onAmendment:
            AMENDMENT.test(call.question) && !ON_THE_BILL.test(call.question)
        }
      ]
    })
  )
  // Stable, so votes of one day keep the order the record has them.
  return votes.sort((a, b) =>
    (a.date ?? "9999").localeCompare(b.date ?? "9999")
  )
}
