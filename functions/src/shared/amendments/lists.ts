import {
  conferenceOf,
  HistoryLine,
  otherPrintings,
  replacedBy,
  textFor
} from "./history"

/**
 * Which bill's amendments a bill's page shows. They are filed to one number, and
 * a bill is printed under another once they are in it: S.3178 became S.3228.
 * Each number the bill had in that chamber shows the same list. Only what the
 * history says links two numbers.
 */

export type Branch = "House" | "Senate"

/** The amendments offered in a chamber to one number. */
export type ListKey = { bill: string; branch: Branch }

export type Shown = {
  /** The lists on a bill's own page. */
  lists: ListKey[]
  /** The ones it links to: of the other chamber's text, or, from the final bill
   * of a conference committee, of both. */
  links: ListKey[]
}

const branchOf = (bill: string): Branch =>
  bill[0] === "H" ? "House" : "Senate"

/**
 * Which lists each of a session's bills shows, from every bill's history and
 * the lists there are. `texts` has the numbers of the whole new texts that an
 * amendment put in a bill's place, by the bill.
 */
export function listsShown(
  histories: ReadonlyMap<string, readonly HistoryLine[]>,
  lists: readonly ListKey[],
  texts: ReadonlyMap<string, readonly string[]> = new Map()
): Map<string, Shown> {
  const key = ({ bill, branch }: ListKey) => `${bill} ${branch}`
  const has = new Map(lists.map(list => [key(list), list]))
  const printings = new Map<string, Set<string>>()
  const link = (a: string, b: string) => {
    printings.set(a, (printings.get(a) ?? new Set()).add(b))
    printings.set(b, (printings.get(b) ?? new Set()).add(a))
  }
  for (const [bill, history] of histories) {
    const { became, was } = otherPrintings(bill, history)
    for (const other of [...became, ...was]) link(bill, other)
  }
  /** Every number a bill was printed under in its own chamber. */
  const family = (bill: string): string[] => {
    const all = [bill]
    for (const one of all)
      for (const other of printings.get(one) ?? [])
        if (!all.includes(other)) all.push(other)
    return all
  }
  const historyOf = (bill: string) => histories.get(bill) ?? []
  const own = (bill: string): ListKey[] => {
    const numbers = family(bill)
    const branch = branchOf(bill)
    return [
      ...numbers.map(number => ({ bill: number, branch })),
      // In the other chamber it had this number alone.
      { bill, branch: branch === "House" ? "Senate" : "House" } as ListKey,
      // A text that took the place of a bill from the other chamber.
      ...numbers.flatMap(number => {
        const other = textFor(historyOf(number))
        return other ? [{ bill: other, branch }] : []
      })
    ].flatMap(one => has.get(key(one)) ?? [])
  }
  /** A new text for a bill, and the lists of that. */
  const replacing = (bill: string) =>
    family(bill)
      .flatMap(number => [
        ...replacedBy(historyOf(number)),
        ...(texts.get(number) ?? [])
      ])
      .flatMap(own)
  const shown = new Map<string, Shown>()
  const unique = (list: ListKey[]) =>
    Array.from(new Map(list.map(one => [key(one), one])).values())
  for (const bill of new Set([
    ...histories.keys(),
    ...lists.map(({ bill }) => bill)
  ])) {
    const mine = unique(own(bill))
    const from = conferenceOf(historyOf(bill))
    const links = unique([
      ...(from ? [...own(from), ...replacing(from)] : []),
      ...replacing(bill)
    ]).filter(one => !mine.includes(one))
    if (mine.length + links.length > 0) shown.set(bill, { lists: mine, links })
  }
  return shown
}
