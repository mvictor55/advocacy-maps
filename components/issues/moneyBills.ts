import { query } from "../getStarted/hearings"
import { historiesFor, listCourtHearings } from "./catalog"
import { readHistories } from "./histories"
import { Stage, stageOf } from "./stage"
import { lineageReach, ThreadBill } from "./threads"

/**
 * The bills the issues don't hold well: the ones that fund the government,
 * and the ones that took in bills from many hearings.
 *
 * An appropriations bill or a bond bill is not about one issue, and a large
 * bill often carries proposals that were heard separately, under several
 * issues. Each such proposal's thread ends in the same bill. This page
 * gives those bills a place of their own.
 *
 * Three groups, each by a rule a reader can check:
 * - Appropriations: the title begins "An Act making appropriations" or
 *   "making certain appropriations", as an appropriations bill's does.
 * - Bonds: the title begins "An Act financing" or "providing for the
 *   financing", or speaks of bonds "to be issued by the Commonwealth". A
 *   bond bill under another title is not found this way.
 * - Omnibus: any other bill that the record leads to from at least ten
 *   bills heard at hearings.
 */
export type MoneyKind = "appropriations" | "bonds"

const APPROPRIATIONS = /^an act making (?:certain )?appropriations\b/i
const BONDS =
  /^an act (?:financing|providing for the financing)\b|\bbonds\b.*\bto be issued by the commonwealth\b/i

export const moneyKindOf = (title: string): MoneyKind | null => {
  const text = title.trim()
  return APPROPRIATIONS.test(text)
    ? "appropriations"
    : BONDS.test(text)
    ? "bonds"
    : null
}

/** How many heard bills a bill must have taken in to be listed as an
 * omnibus. */
export const OMNIBUS = 10

export type MoneyBill = {
  id: string
  title: string
  stage: Stage
  /** How many bills heard at hearings the record leads from to this bill;
   * null where the heard bills' histories could not be read. */
  tookIn: number | null
  /** The time of its latest recorded action, as the record has it. */
  last: string | null
}

/** Bills of one title: the versions of one budget, or of one bond bill. */
export type MoneyGroup = { title: string; bills: MoneyBill[] }

export type MoneyPageProps = {
  court: number
  appropriations: MoneyGroup[]
  bonds: MoneyGroup[]
  omnibus: MoneyBill[]
}

/** For each bill some heard bill's lineage leads to, the heard bills that
 * lead there. */
export function takenIn(
  heard: string[],
  bills: Map<string, ThreadBill>
): Map<string, Set<string>> {
  const reach = lineageReach(bills)
  const into = new Map<string, Set<string>>()
  for (const id of new Set(heard)) {
    for (const reached of reach(id)) {
      if (reached === id) continue
      if (!into.has(reached)) into.set(reached, new Set())
      into.get(reached)!.add(id)
    }
  }
  return into
}

const asMoneyBill = (
  bill: ThreadBill,
  into: Map<string, Set<string>> | null
): MoneyBill => ({
  id: bill.id,
  title: bill.title.trim(),
  stage: stageOf(
    [
      bill.actions.map((action, i) => ({
        action,
        branch: bill.branches?.[i] ?? ""
      }))
    ],
    false
  ),
  tookIn: into ? into.get(bill.id)?.size ?? 0 : null,
  last: bill.lastDate ?? null
})

const latestFirst = (a: MoneyBill, b: MoneyBill) =>
  (b.last ?? "").localeCompare(a.last ?? "") || a.id.localeCompare(b.id)

/** Bills grouped by title, the largest group first; within a group, the
 * bill acted on most recently first. A title's closing period is not part
 * of it. */
export function byTitle(bills: MoneyBill[]): MoneyGroup[] {
  const groups = new Map<string, MoneyBill[]>()
  for (const bill of bills) {
    const title = bill.title.replace(/\.$/, "")
    groups.set(title, [...(groups.get(title) ?? []), bill])
  }
  return [...groups]
    .map(([title, list]) => ({ title, bills: list.sort(latestFirst) }))
    .sort(
      (a, b) =>
        b.bills.length - a.bills.length || a.title.localeCompare(b.title)
    )
}

/**
 * The bills that took in at least `min` heard bills, leaving out `not`,
 * the most first. A proposal that changed number after it took them in is
 * reached by the same heard bills under each number; only the number acted
 * on most recently is kept.
 */
export function omnibusOf(
  into: Map<string, Set<string>>,
  bills: Map<string, ThreadBill>,
  not: Set<string>,
  min = OMNIBUS
): MoneyBill[] {
  const latest = new Map<string, MoneyBill>()
  for (const [id, heard] of into) {
    const bill = bills.get(id)
    if (!bill || heard.size < min || not.has(id)) continue
    const key = [...heard].sort().join(",")
    const candidate = asMoneyBill(bill, into)
    const kept = latest.get(key)
    if (!kept || latestFirst(candidate, kept) < 0) latest.set(key, candidate)
  }
  return [...latest.values()].sort(
    (a, b) => (b.tookIn ?? 0) - (a.tookIn ?? 0) || a.id.localeCompare(b.id)
  )
}

/** The words the search is asked for; the titles it returns are then read
 * by the rules above, so a wide net costs nothing. */
const SEARCHES = ["appropriations", "financing", "bonds"]

/** Everything the page renders, read server-side. The search index finds
 * the bills by title; their histories and those of every bill heard are
 * read as the catalog reads them. */
export async function loadMoneyBills(court: number): Promise<MoneyPageProps> {
  const [hearings, found] = await Promise.all([
    listCourtHearings(court),
    query<{ number: string; title: string }>(
      SEARCHES.map(q => ({
        collection: "bills",
        q,
        query_by: "title",
        filter_by: `court:=${court}`,
        per_page: 250,
        num_typos: 0,
        include_fields: "number,title"
      }))
    )
  ])
  const held = hearings.filter(h => h.billIds.length > 0)
  const kinds = new Map<string, MoneyKind>()
  for (const result of found) {
    for (const { document } of result.hits ?? []) {
      const kind = moneyKindOf(document.title ?? "")
      if (kind && /^[A-Za-z0-9]+$/.test(document.number))
        kinds.set(document.number, kind)
    }
  }

  const heardBills = await historiesFor(court, held)
  const bills = new Map(heardBills ?? [])
  const unread = [...kinds.keys()].filter(id => !bills.has(id))
  if (unread.length > 0)
    for (const [id, bill] of await readHistories(court, unread))
      bills.set(id, bill)

  const into = heardBills
    ? takenIn(
        held.flatMap(h => h.billIds),
        bills
      )
    : null
  const listed = (kind: MoneyKind) =>
    byTitle(
      [...kinds]
        .filter(([id, k]) => k === kind && bills.has(id))
        .map(([id]) => asMoneyBill(bills.get(id)!, into))
    )
  return {
    court,
    appropriations: listed("appropriations"),
    bonds: listed("bonds"),
    omnibus: into ? omnibusOf(into, bills, new Set(kinds.keys())) : []
  }
}
