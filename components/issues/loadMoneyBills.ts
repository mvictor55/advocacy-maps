import { sortedByNumber } from "../../functions/src/shared"
import { query } from "../getStarted/hearings"
import { historiesFor, listCourtHearings } from "./catalog"
import { readHistories } from "./histories"
import type { BillFate } from "./fates"
import {
  lineageReach,
  readVersions,
  ThreadBill
} from "../../functions/src/shared"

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
 *   financing", or speaks of bonds "to be issued by the Commonwealth"; or its
 *   text has the State Treasurer issue and sell bonds and runs to at least ten
 *   sections (bondBillByText). A long bill's title often says nothing of
 *   bonds: "An Act relative to economic development in the commonwealth".
 *   One that also amends at least ten chapters of the General Laws covers many
 *   subjects, and says so.
 * - Omnibus: any other bill, not itself heard at a hearing, that the record
 *   leads to from at least ten bills that were, and that did not give way
 *   to a later number.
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

/** The least sections of a bond bill found by its text. A few bills on one
 * program, such as a loan fund for seniors' property taxes, also have the
 * Treasurer sell bonds, in a handful of sections. */
export const BOND_SECTIONS = 10

/** How many chapters of the General Laws a bill amends when it covers many
 * subjects. */
export const MANY_LAWS = 10

const SELLS_BONDS =
  /state treasurer shall\b[^.]{0,200}\bissue and sell bonds of the commonwealth/i
const SECTION = /(?:^|\s)SECTION\s+\d+[A-Z]?\./g
const AMENDS =
  /\bchapter (\d+[A-Z]*)\s+of the General Laws[^.]{0,220}?\b(?:is|are) hereby (?:further )?amended/gi

/** Whether a bill's text makes it a bond bill, whatever its title. */
export const bondBillByText = (text: string) =>
  SELLS_BONDS.test(text) && (text.match(SECTION)?.length ?? 0) >= BOND_SECTIONS

/** Whether a bill's text amends so many different laws that it is not about
 * one subject. */
export const amendsManyLaws = (text: string) =>
  new Set(
    [...text.matchAll(AMENDS)].map(([, chapter]) => chapter.toUpperCase())
  ).size >= MANY_LAWS

/** How many heard bills a bill must have taken in to be listed as an
 * omnibus. */
export const OMNIBUS = 10

export type MoneyBill = {
  id: string
  title: string
  /** What happened to it (fates.ts). */
  fate: BillFate
  /** How many bills heard at hearings the record leads from to this bill;
   * null where the heard bills' histories could not be read. */
  tookIn: number | null
  /** The time of its latest recorded action, as the record has it. */
  last: string | null
  /** Set on a bond bill that amends many different laws. */
  manySubjects?: boolean
}

/** Bills of one title: the versions of one budget, or of one bond bill. */
export type MoneyGroup = { title: string; bills: MoneyBill[] }

export type MoneyPageProps = {
  court: number
  appropriations: MoneyGroup[]
  bonds: MoneyGroup[]
  omnibus: MoneyBill[]
  /** Those somebody read and found to cover many subjects, that no rule
   * finds. */
  read: MoneyGroup[]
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

const moneyBillsFrom = (bills: Map<string, ThreadBill>) => {
  const { statusOf } = readVersions(bills)
  return (id: string, into: Map<string, Set<string>> | null): MoneyBill => {
    const { stage, end, went } = statusOf(id)
    const bill = bills.get(id)!
    return {
      id,
      title: bill.title.trim(),
      fate: { id, stage, end, went },
      tookIn: into ? into.get(id)?.size ?? 0 : null,
      last: bill.lastDate ?? null
    }
  }
}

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
 * The bills that took in at least `min` heard bills, the most first.
 *
 * Only a bill that was not itself heard counts: bills heard together and
 * joined by the record all lead to one another, and each would otherwise be
 * listed as having taken in the rest. And only the end of the line counts:
 * a bill whose own record leads on to another such bill gave way to it.
 * Bills in `not` are left out; they are listed elsewhere.
 */
export function omnibusOf(
  into: Map<string, Set<string>>,
  bills: Map<string, ThreadBill>,
  heard: Set<string>,
  not: Set<string>,
  min = OMNIBUS
): MoneyBill[] {
  const large = [...into]
    .filter(
      ([id, taken]) => taken.size >= min && bills.has(id) && !heard.has(id)
    )
    .map(([id]) => id)
  const reach = lineageReach(bills)
  const leadsTo = new Map(large.map(id => [id, new Set(reach(id))]))
  const last = (id: string) => bills.get(id)?.lastDate ?? ""
  const asMoneyBill = moneyBillsFrom(bills)
  return (
    large
      .filter(
        id =>
          !large.some(
            other =>
              other !== id &&
              leadsTo.get(id)!.has(other) &&
              // Two that lead to each other: the one acted on later stays.
              (!leadsTo.get(other)!.has(id) ||
                last(other) > last(id) ||
                (last(other) === last(id) && other < id))
          )
      )
      // A bill that gave way to one listed elsewhere is left out with it.
      .filter(id => !not.has(id))
      .map(id => asMoneyBill(id, into))
      .sort(
        (a, b) => (b.tookIn ?? 0) - (a.tookIn ?? 0) || a.id.localeCompare(b.id)
      )
  )
}

/** The words the search is asked for; the titles it returns are then read
 * by the rules above, so a wide net costs nothing. */
const SEARCHES = ["appropriations", "financing", "bonds"]

/** The words of the section that authorizes bonds, asked for in the bills'
 * texts. About 30 bills of a session have them. */
const BOND_WORDS = '"issue and sell bonds"'

type BillText = { number: string; title: string; body?: string }

/** Everything the page renders, read server-side. The search index finds
 * the bills by title; their histories and those of every bill heard are
 * read as the catalog reads them. */
export async function loadMoneyBills(court: number): Promise<MoneyPageProps> {
  const [{ many: byHand }, hearings, found, [withBonds]] = await Promise.all([
    sortedByNumber(court),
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
    ),
    query<BillText>([
      {
        collection: "bills",
        q: BOND_WORDS,
        query_by: "body",
        filter_by: `court:=${court}`,
        per_page: 250,
        num_typos: 0,
        include_fields: "number,title,body",
        highlight_fields: "none"
      }
    ])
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

  // By their text, those the titles did not give away.
  const many = new Set(byHand)
  const read = new Set<string>()
  const titles = new Set<string>()
  const readTexts = (found: { document: BillText }[]) => {
    for (const { document } of found) {
      const { number, title, body } = document
      if (read.has(number) || !/^[A-Za-z0-9]+$/.test(number)) continue
      read.add(number)
      if (!body || !bondBillByText(body)) continue
      titles.add(title)
      if (!kinds.has(number)) kinds.set(number, "bonds")
      if (amendsManyLaws(body)) many.add(number)
    }
  }
  readTexts(withBonds?.hits ?? [])
  // The search does not see a phrase deep in a very long text (S.3228 has it
  // 580,000 letters in), so the other versions of each bill are read too.
  if (titles.size > 0)
    for (const result of await query<BillText>(
      [...titles].map(title => ({
        collection: "bills",
        q: title,
        query_by: "title",
        filter_by: `court:=${court} && title:=\`${title.replace(/`/g, "")}\``,
        per_page: 50,
        num_typos: 0,
        include_fields: "number,title,body",
        highlight_fields: "none"
      }))
    ))
      readTexts(result.hits ?? [])

  const heardBills = await historiesFor(court, held)
  const bills = new Map(heardBills ?? [])
  const unread = [...kinds.keys(), ...byHand].filter(id => !bills.has(id))
  if (unread.length > 0)
    for (const [id, bill] of await readHistories(court, unread))
      bills.set(id, bill)

  const into = heardBills
    ? takenIn(
        held.flatMap(h => h.billIds),
        bills
      )
    : null
  const asMoneyBill = moneyBillsFrom(bills)
  const marked = (id: string) => (many.has(id) ? { manySubjects: true } : {})
  const listed = (kind: MoneyKind) =>
    byTitle(
      [...kinds]
        .filter(([id, k]) => k === kind && bills.has(id))
        .map(([id]) => ({
          ...asMoneyBill(id, into),
          ...marked(id)
        }))
    )
  const omnibus = into
    ? omnibusOf(
        into,
        bills,
        new Set(held.flatMap(h => h.billIds)),
        new Set(kinds.keys())
      ).map(bill => ({ ...bill, ...marked(bill.id) }))
    : []
  const shown = new Set([...kinds.keys(), ...omnibus.map(bill => bill.id)])
  return {
    court,
    appropriations: listed("appropriations"),
    bonds: listed("bonds"),
    omnibus,
    read: byTitle(
      [...byHand]
        .filter(id => !shown.has(id) && bills.has(id))
        .map(id => ({ ...asMoneyBill(id, into), ...marked(id) }))
    )
  }
}
