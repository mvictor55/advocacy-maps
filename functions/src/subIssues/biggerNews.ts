import type { BiggerBillNotificationFields } from "../notifications/types"
import {
  BiggerBill,
  BiggerMatch,
  Ending,
  matchesToShow,
  resultOf
} from "../shared/biggerBills"
import { nextSessionDay } from "../shared"

export type BiggerNews = Pick<
  BiggerBillNotificationFields["notification"],
  "change" | "result" | "biggerBill" | "bills" | "billCount"
>

/** What there is to tell of one proposal in a bigger bill, once. */
export type BiggerNotice = {
  match: BiggerMatch
  /** The notice's place in a reader's notifications. It names the notice, so
   * the same one is never written twice. */
  id: string
  news: BiggerNews
}

/** For how many days a notice is given. Whoever follows the proposal later
 * finds it on its page, and is not told as news. */
export const NEWS_DAYS = 14

const daysSince = (day: string, today: string) =>
  (Date.parse(today) - Date.parse(day)) / 86_400_000

/**
 * What the followers of a bigger bill's proposals are owed today, which is a
 * day in Massachusetts, "2027-01-08".
 *
 * - Only of matches a person has confirmed, and only of places that share
 *   wording. One that is only similar can be on a page, labeled so, and no
 *   notice is ever sent of it.
 * - That it is confirmed, while the bill is undecided; and how the bill ended,
 *   once it has. A match confirmed after that has the second alone.
 * - Of a bill that became law, once its final text has been compared: before
 *   that there is no saying what became of the proposal.
 */
export function biggerNotices(
  bill: BiggerBill,
  ending: Ending,
  today: string
): BiggerNotice[] {
  const { court, key, name, versions, final, compared } = bill
  return matchesToShow(bill, false).flatMap(shown => {
    const match = {
      ...shown,
      places: shown.places.filter(({ kind }) => kind === "shares")
    }
    if (match.places.length === 0) return []
    const confirmedOn = match.places
      .flatMap(({ checked }) => checked?.on ?? [])
      .sort()
      .pop()!
    const tell = (
      kind: "confirmed" | "ended",
      since: (string | null)[],
      change: BiggerNews["change"],
      result: BiggerNews["result"],
      ids: string[]
    ): BiggerNotice[] => {
      const from = since
        .flatMap(day => day ?? [])
        .sort()
        .pop()
      const age = from ? daysSince(from, today) : NaN
      if (!(age >= 0 && age <= NEWS_DAYS)) return []
      return [
        {
          match,
          id: `bigger-${court}-${key}-${match.number}-${kind}`,
          news: {
            change,
            result,
            biggerBill: name,
            bills: ids.map(id => ({ id, title: "" })),
            billCount: ids.length
          }
        }
      ]
    }
    const inVersions = versions
      .map(version => version.bill)
      .filter(id => match.places.some(place => place.version === id))
    switch (ending.how) {
      case "undecided":
        return tell("confirmed", [confirmedOn], "confirmed", null, inVersions)
      case "died":
        return tell(
          "ended",
          [confirmedOn, nextSessionDay(court)],
          "died",
          null,
          inVersions
        )
      default: {
        const result = resultOf(match.places)
        return final && compared && result
          ? tell("ended", [confirmedOn, compared], ending.how, result, [final])
          : []
      }
    }
  })
}
