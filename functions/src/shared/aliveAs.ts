import { areCompanions, filedTitleKey, heardTogether } from "./companions"
import { followLineage, ThreadBill } from "./lineage"
import { proposalStands } from "./stands"

/** The spellings of a title to ask for: the record writes one now and then with
 * a space or a period after it. */
export const titleSpellings = (title: string) => {
  const plain = title.trim()
  return [plain, `${plain} `, `${plain}.`]
}

/**
 * Every number of the proposal a bill is one of, itself among them. `bills`
 * holds the bills asked about, the ones filed under their titles and what the
 * records of all of them lead to. They are one proposal where the record or a
 * title joins them, as on the issue pages (components/issues/threads.ts).
 */
export function numbersAmong(
  bills: Map<string, ThreadBill>
): (id: string) => string[] {
  const parent = new Map<string, string>()
  const find = (id: string): string => {
    const up = parent.get(id) ?? id
    if (up === id) return id
    const root = find(up)
    parent.set(id, root)
    return root
  }
  const join = (a: string, b: string) => parent.set(find(a), find(b))
  const { links, reached } = followLineage([...bills.keys()], bills)
  for (const link of links) join(link.from, link.to)
  const byTitle = new Map<string, ThreadBill[]>()
  for (const bill of bills.values()) {
    const key = filedTitleKey(bill.title)
    if (key) byTitle.set(key, [...(byTitle.get(key) ?? []), bill])
  }
  for (const same of byTitle.values()) {
    same.forEach((bill, i) =>
      same
        .slice(i + 1)
        .filter(other => heardTogether(bill, other))
        .forEach(other => join(bill.id, other.id))
    )
    const pair = areCompanions([
      ...new Map(
        same.map(({ id }) => [
          find(id),
          same.filter(other => find(other.id) === find(id))
        ])
      ).values()
    ])
    if (pair)
      join(same[0].id, same.find(b => find(b.id) !== find(same[0].id))!.id)
  }
  const numbers = new Map<string, string[]>()
  for (const id of reached) {
    const own = numbers.get(find(id))
    if (own) own.push(id)
    else numbers.set(find(id), [id])
  }
  return id => numbers.get(find(id)) ?? [id]
}

/**
 * The bills among some that were set aside while their proposal goes on, by
 * id, each with the number that carries the proposal now: for wherever a bill
 * is shown or told of by itself. "Sent to study" is true of H.3121 and is not
 * the end of its proposal, which is alive as S.1999.
 */
export function aliveAs(
  ids: Iterable<string>,
  bills: Map<string, ThreadBill>
): Map<string, string> {
  const numbersOf = numbersAmong(bills)
  const alive = new Map<string, string>()
  for (const id of ids) {
    if (!bills.has(id)) continue
    const { carriedBy, aside, live } = proposalStands(numbersOf(id), bills)
    if (live.length > 0 && aside.some(a => a.id === id))
      alive.set(id, carriedBy)
  }
  return alive
}
