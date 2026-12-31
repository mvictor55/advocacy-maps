import { OTHER_PART } from "../shared"

/**
 * Where a bill nobody has sorted might go, for the person who sorts it
 * (scripts/firebase-admin/listUnsortedBills.ts). Nothing on the site uses this,
 * and nothing is placed by it: words in a title are a hint and no more, and a
 * guess would be sent to a sub-issue's followers.
 *
 * There are two hints: a bill of last session's by the same sponsor whose title
 * shares its less common words, and a hearing where most of the bills already
 * sorted are in one sub-issue. "Other" is never suggested. It is for a bill
 * somebody has read.
 */

export type LastBill = {
  id: string
  title: string
  part: number
  sponsor?: string
}
export type UnsortedBill = { id: string; title: string; sponsor?: string }
export type SuggestedPlace = {
  part: number
  because:
    | { sponsorsBill: string; title: string }
    | { hearing: number; there: number; of: number }
}

/** How much of two titles must be shared, from 0 to 1. */
const ALIKE = 0.4
/** Fewer sorted bills than this say nothing of a hearing. */
const ENOUGH_SORTED = 4

const wordsOf = (title: string) =>
  new Set(
    (title.toLowerCase().match(/[a-z0-9]+/g) ?? [])
      .filter(word => word.length > 2)
      .map(word => word.replace(/(ing|ed|es|s)$/, ""))
  )

export function suggestPlaces(
  bills: UnsortedBill[],
  {
    last,
    placed,
    hearings
  }: {
    /** Last session's bills, each with its sub-issue. */
    last: LastBill[]
    /** This session's bills that have a sub-issue. */
    placed: Map<string, number>
    /** This session's hearings, with the bills on their agendas. */
    hearings: { eventId: number; bills: { id: string }[] }[]
  }
): Map<string, SuggestedPlace[]> {
  const known = last
    .filter(bill => bill.part !== OTHER_PART)
    .map(bill => ({ ...bill, words: wordsOf(bill.title) }))
  // A word many titles have, such as "act" or the issue's own name, tells
  // little; one that few have tells most.
  const inTitles = new Map<string, number>()
  for (const { words } of known)
    for (const word of words) inTitles.set(word, (inTitles.get(word) ?? 0) + 1)
  const weight = (word: string) =>
    Math.log((known.length + 1) / ((inTitles.get(word) ?? 0) + 1))
  const weigh = (words: Iterable<string>) =>
    [...words].reduce((sum, word) => sum + weight(word), 0)

  const bySponsor = ({ title, sponsor }: UnsortedBill): SuggestedPlace[] => {
    if (!sponsor) return []
    const words = wordsOf(title)
    const [best] = known
      .filter(bill => bill.sponsor === sponsor)
      .map(bill => {
        const shared = [...words].filter(word => bill.words.has(word))
        const all = weigh(words) + weigh(bill.words)
        return { bill, alike: all > 0 ? (2 * weigh(shared)) / all : 0 }
      })
      .sort((a, b) => b.alike - a.alike)
    return best && best.alike >= ALIKE
      ? [
          {
            part: best.bill.part,
            because: { sponsorsBill: best.bill.id, title: best.bill.title }
          }
        ]
      : []
  }

  const heardWith = ({ id }: UnsortedBill): SuggestedPlace[] =>
    hearings
      .filter(hearing => hearing.bills.some(bill => bill.id === id))
      .flatMap(({ eventId, bills }) => {
        const parts = [...new Set(bills.map(bill => bill.id))].flatMap(
          bill => placed.get(bill) ?? []
        )
        if (parts.length < ENOUGH_SORTED) return []
        const there = (part: number) => parts.filter(p => p === part).length
        const most = [...new Set(parts)]
          .filter(part => part !== OTHER_PART)
          .find(part => there(part) > parts.length / 2)
        return most === undefined
          ? []
          : [
              {
                part: most,
                because: {
                  hearing: eventId,
                  there: there(most),
                  of: parts.length
                }
              }
            ]
      })

  return new Map(
    bills.map(bill => [bill.id, [...bySponsor(bill), ...heardWith(bill)]])
  )
}
