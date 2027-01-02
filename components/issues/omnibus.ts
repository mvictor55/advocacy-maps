import {
  asInside,
  Carrier,
  CarrierNow,
  Differs,
  differsFrom,
  DAYS_TO_SIGN,
  Happened,
  happenedTo,
  InsideProposal,
  insideOf,
  isChecked,
  Omnibus,
  omnibusOf,
  readCarrier,
  sharesOf,
  textsOf
} from "../../functions/src/shared/omnibus"
import { byNumber, subIssueOf } from "../../functions/src/shared"
import { loadOrigins, Origins } from "../amendments/load"
import { flags } from "../featureFlags"
import { isIssue, IssueKey } from "../getStarted/issues"
import { omnibusHref, proposalHref } from "./address"
import { conferenceOn } from "./conferenceOn"
import { readHistories, readWithLater } from "./histories"
import { LawsView, lawsOfInside } from "./laws"
import { Neighbor, readNeighbors } from "./neighbors"
import type { ProposalPart } from "./loadProposal"
import { proposalBills, versionsOf } from "./proposals"
import { sessionOver } from "./session"
import type { IssueConference } from "./types"

/**
 * Omnibus proposals, and every other bill that carries proposals, as the pages
 * show them: which proposals are in each, found by comparing texts or read from
 * its own (functions/src/shared/omnibus), and what happened to them there. It
 * is no part of the Legislature's record, and nothing here changes where a
 * proposal's own bills stand.
 *
 * Server only: the files are not sent to the browser, only what a page shows
 * of them.
 */

/** A bill that carries proposals, as every page names it. */
export type CarrierView = Pick<Carrier, "court" | "key" | "name"> & {
  title: string
  versions: Pick<Carrier["versions"][number], "bill" | "branch">[]
  final: string | null
  now: CarrierNow
  /** Its conference committee's page. */
  conference: IssueConference | null
  href: string
}

/** What happened to a proposal in a bill that carries it. */
export type InCarrier = {
  carrier: CarrierView
  happened: Happened
  /** How the carrier's texts differ from each of the proposal's bills: only the
   * final text's, once there is one. */
  differs: Differs[]
  /** Whether a person has checked every match it goes by. */
  checked: boolean
  /** Which amendment added its sections, by the carrier's text. */
  origins: Origins
}

/** The sections of a proposal in each of a carrier's texts: as the carrier was
 * read, or those that a comparison with the proposal's bills found. */
function sectionsIn(
  { carried, inside }: Pick<Omnibus, "carried" | "inside">,
  carrier: Carrier,
  bills: readonly string[]
): Record<string, readonly string[]> {
  const read = inside.find(
    one =>
      one.carrier === carrier.key && one.own.some(bill => bills.includes(bill))
  )
  if (read)
    return Object.fromEntries(
      Object.entries(read.texts).map(([bill, { sections }]) => [bill, sections])
    )
  return Object.fromEntries(
    sharesOf(carrier, carried, bills).map(share => [
      share.version,
      (
        carried.find(
          ({ version, bill }) =>
            version === share.version && bill === share.bill
        )?.sections ?? []
      ).map(([, section]) => section)
    ])
  )
}

const capital = (words: string) => words[0].toUpperCase() + words.slice(1)

/** Where a carrier stands, read from its record each time a page is drawn. One
 * whose record could not be read has no page for now. */
async function readNow(carrier: Carrier): Promise<CarrierView> {
  const { court, key, name, title, versions, final } = carrier
  const numbers = versions.map(({ bill }) => bill)
  const [records, conference] = await Promise.all([
    readWithLater(court, final ? [final.bill, ...numbers] : numbers),
    conferenceOn(court, numbers)
  ])
  return {
    court,
    key,
    name,
    title: title ?? capital(name),
    versions: versions.map(({ bill, branch }) => ({ bill, branch })),
    final: final?.bill ?? null,
    now: readCarrier(
      carrier,
      records,
      sessionOver(court),
      sessionOver(court, Date.now() - DAYS_TO_SIGN * 86_400_000)
    ),
    conference,
    href: omnibusHref(court, key)
  }
}

/** What happened to a proposal, by its bill numbers, in each bill that carries
 * it. A carrier whose record can't be read is left out. */
export async function loadInCarriers(
  court: number,
  bills: readonly string[]
): Promise<InCarrier[]> {
  if (!flags().omnibusProposals) return []
  const omnibus = omnibusOf(court)
  const { carriers, carried, checks } = omnibus
  const found = await Promise.all(
    carriers.map(async carrier => {
      const shares = sharesOf(carrier, carried, bills)
      if (shares.length === 0) return null
      const [view, origins] = await Promise.all([
        readNow(carrier).catch(() => null),
        loadOrigins(court, sectionsIn(omnibus, carrier, bills))
      ])
      const happened = view && happenedTo(shares, carrier, view.now)
      return happened
        ? {
            carrier: view,
            happened,
            differs: differsFrom(carrier, carried, bills),
            checked: isChecked(shares, checks),
            origins
          }
        : null
    })
  )
  return found.flatMap(one => one ?? [])
}

/** The page of the carrier that a bill is a text of, for the bill's own. */
export function carrierOf(
  court: number,
  bills: readonly string[]
): Pick<CarrierView, "title" | "href"> | null {
  if (!flags().omnibusProposals) return null
  const carrier = omnibusOf(court).carriers.find(({ versions, final }) =>
    [...versions, ...(final ? [final] : [])].some(({ bill }) =>
      bills.includes(bill)
    )
  )
  return carrier
    ? {
        title: carrier.title ?? capital(carrier.name),
        href: omnibusHref(court, carrier.key)
      }
    : null
}

/** An omnibus proposal read for an issue, for that issue's page. */
export type ListedOmnibus = { title: string; href: string; count: number }

export const listOmnibus = (court: number, issue: string): ListedOmnibus[] => {
  if (!flags().omnibusProposals) return []
  const omnibus = omnibusOf(court)
  return omnibus.carriers
    .filter(({ readFor }) => readFor === issue)
    .map(carrier => ({
      title: carrier.title ?? capital(carrier.name),
      href: omnibusHref(court, carrier.key),
      count: insideOf(omnibus, carrier).length
    }))
}

/** The address of a proposal inside a carrier: the page of its own bill, or
 * the one under its key. */
const hrefOf = (court: number, { key, page, own }: InsideProposal) =>
  proposalHref(court, page ? key : own[0])

/** A proposal inside a carrier, as a list shows it. */
export type ListedInside = {
  name: string
  href: string
  /** The carrier's page. */
  carrier: { name: string; href: string }
  /** Which of its texts have it. */
  versions: { bill: string; branch: "House" | "Senate" | null }[]
}

/** The proposals inside omnibus proposals that are associated with a sub-issue:
 * for its page. Those with a bill of their own are on its list already. */
export function listInside(court: number, subIssue: number): ListedInside[] {
  if (!flags().omnibusProposals) return []
  const omnibus = omnibusOf(court)
  return omnibus.carriers.flatMap(carrier =>
    insideOf(omnibus, carrier)
      .filter(({ subIssues, page }) => page && subIssues.includes(subIssue))
      .map(inside => ({
        name: inside.name,
        href: hrefOf(court, inside),
        carrier: {
          name: carrier.name,
          href: omnibusHref(court, carrier.key)
        },
        versions: textsOf(carrier, inside).flatMap(({ bill, of }) =>
          of === "Governor"
            ? []
            : [{ bill, branch: of === "final" ? null : of }]
        )
      }))
  )
}

/** A bill another page is about, with its proposal's address. */
export type BillLink = { bill: string; title: string; href: string }

/** A row of an omnibus proposal's page. */
export type OmnibusRow = {
  key: string
  name: string
  href: string
  /** Its own bills, and the ones introduced before that hold it beside other
   * proposals. */
  own: BillLink[]
  before: BillLink[]
  /** The Governor's version, where it was in that and in no bill before. */
  governor: string | null
  /** By the carrier's texts: the sections that have it, and how many of its
   * own sections have a match where that was counted. Null where a text has
   * none of it. */
  texts: Record<
    string,
    { sections: readonly string[]; found?: number; of?: number } | null
  >
  /** Which amendment added it, by the carrier's text. */
  origins: Origins
}

export type OmnibusPageProps = {
  carrier: CarrierView
  /** The issue it was read for; null where the page has only the proposals
   * that were found by comparing texts. */
  readFor: IssueKey | null
  rows: OmnibusRow[]
  /** Whether a person has checked every match on the page. */
  checked: boolean
  /** Whether AI was asked about any of them. */
  byAi: boolean
}

/** The titles of some bills, and the address of the proposal of each. */
async function linksTo(court: number, ids: readonly string[]) {
  const bills = await readWithLater(court, [...new Set(ids)])
  const versions = versionsOf(bills, [])
  return {
    bills,
    versions,
    link: (bill: string): BillLink => ({
      bill,
      title: bills.get(bill)?.title ?? "",
      href: proposalHref(court, versions.leadOf(bill))
    })
  }
}

/** An omnibus proposal's page: the proposals in it. */
export async function loadOmnibusPage(
  court: number,
  key: string
): Promise<OmnibusPageProps | null> {
  const omnibus = omnibusOf(court)
  const carrier = omnibus.carriers.find(one => one.key === key)
  if (!carrier) return null
  const inside = insideOf(omnibus, carrier)
  const numbers = [
    ...carrier.versions.map(({ bill }) => bill),
    ...(carrier.final ? [carrier.final.bill] : [])
  ]
  const carried = omnibus.carried.filter(({ version }) =>
    numbers.includes(version)
  )
  const [view, { bills, versions, link }] = await Promise.all([
    readNow(carrier),
    linksTo(court, [
      ...inside.flatMap(({ own, before }) => [...own, ...before]),
      ...(carrier.readFor ? [] : carried.map(({ bill }) => bill))
    ])
  ])
  const rows: Omit<OmnibusRow, "origins">[] = carrier.readFor
    ? inside.map(one => {
        const { key, name, own, before, texts } = one
        const governor = textsOf(carrier, one).find(
          ({ of }) => of === "Governor"
        )
        return {
          key,
          name,
          href: hrefOf(court, one),
          own: own.map(link),
          before: before.map(link),
          governor:
            own.length + before.length === 0 ? governor?.bill ?? null : null,
          texts: Object.fromEntries(
            numbers.map(bill => [bill, texts[bill] ?? null])
          )
        }
      })
    : // One row for each proposal, with all of its bills that match.
      [...new Set(carried.map(({ bill }) => versions.leadOf(bill)))]
        .sort(byNumber)
        .map(lead => {
          const own = versions.numbersOf(lead)
          const shares = sharesOf(carrier, omnibus.carried, own)
          return {
            key: lead,
            name: proposalBills(versions, bills, lead).title,
            href: proposalHref(court, lead),
            own: own.filter(id => bills.has(id)).map(link),
            before: [],
            governor: null,
            texts: Object.fromEntries(
              numbers.map(version => {
                const share = shares.find(one => one.version === version)
                const match = carried.find(
                  one => one.version === version && one.bill === share?.bill
                )
                return [
                  version,
                  share && match
                    ? {
                        sections: match.sections.map(([, section]) => section),
                        found: share.found,
                        of: share.of
                      }
                    : null
                ]
              })
            )
          }
        })
  return {
    carrier: view,
    readFor:
      carrier.readFor && isIssue(carrier.readFor) ? carrier.readFor : null,
    rows: await Promise.all(
      rows.map(async row => ({
        ...row,
        origins: await loadOrigins(
          court,
          Object.fromEntries(
            Object.entries(row.texts).flatMap(([bill, text]) =>
              text ? [[bill, text.sections]] : []
            )
          )
        )
      }))
    ),
    byAi: carried.some(({ byAi }) => byAi),
    checked:
      carried.length > 0 &&
      carried.every(({ bill, version }) =>
        omnibus.checks.some(
          check =>
            check.holds && check.bill === bill && check.version === version
        )
      )
  }
}

/** One text that has a proposal, on its page. */
export type InsideTextView = {
  bill: string
  /** Whose version it is; the text both chambers agreed to is `final`. */
  of: "Governor" | "House" | "Senate" | "final"
  says: string
  sections: readonly string[]
  /** The day its chamber passed it, or it was filed. */
  passed: string | null
  posted: string | null
}

/** The page of a proposal that no bill is just about. */
export type InsidePageProps = {
  court: number
  /** Its key in its address. React keeps the name `key` for itself. */
  insideKey: string
  name: string
  would: string
  carrier: CarrierView
  happened: Happened
  texts: InsideTextView[]
  parts: ProposalPart[]
  before: BillLink[]
  /** The laws its sections would change; null where they name none. */
  laws: LawsView | null
  /** Others of each sub-issue it is associated with. */
  neighbors: { part: ProposalPart; proposals: Neighbor[] }[]
  /** Which amendment added it, by the carrier's text. */
  origins: Origins
}

const NEIGHBORS = 6

/** Its sub-issues, as a proposal's page has them. */
const partsOf = ({ subIssues }: InsideProposal): ProposalPart[] =>
  subIssues.flatMap(id => {
    const listed = subIssueOf(id)
    return listed
      ? [{ issue: listed.issue, id, name: listed.name, checked: false }]
      : []
  })

/** The key some bills' proposal has its page under: it was first seen inside an
 * omnibus proposal, and one of these, filed since, is just about it. */
export const insideKeyOf = (
  { inside }: Pick<Omnibus, "inside">,
  bills: readonly string[]
): string | null =>
  inside.find(({ page, own }) => page && own.some(id => bills.includes(id)))
    ?.key ?? null

/** The proposal an address names by its key. */
export const insideByKey = (
  omnibus: Pick<Omnibus, "inside">,
  key: string
): InsideProposal | null =>
  omnibus.inside.find(one => one.key === key && one.page) ?? null

/**
 * The page of a proposal by its key. One that has a bill of its own by now is
 * that bill's proposal, whose page is then at the same address:
 * `{ bill }` says which to load. Null for a key that is no page's.
 */
export async function loadInsidePage(
  court: number,
  key: string,
  omnibus = omnibusOf(court)
): Promise<InsidePageProps | { bill: string } | null> {
  const inside = insideByKey(omnibus, key)
  if (!inside) return null
  if (inside.own.length > 0) return { bill: inside.own[0] }
  const carrier = omnibus.carriers.find(one => one.key === inside.carrier)
  if (!carrier) return null
  const texts = textsOf(carrier, inside)
  const governor = texts.filter(({ of }) => of === "Governor")
  const parts = partsOf(inside)
  const [view, filed, { link }, neighbors] = await Promise.all([
    readNow(carrier),
    readHistories(
      court,
      governor.map(({ bill }) => bill)
    ).catch(() => new Map()),
    linksTo(court, inside.before),
    Promise.all(
      parts.map(async part => ({
        part,
        proposals: await readNeighbors(
          court,
          part,
          carrier.versions.map(({ bill }) => bill),
          NEIGHBORS
        ).catch(() => [])
      }))
    )
  ])
  const happened = happenedTo(asInside(carrier, inside), carrier, view.now)
  if (!happened) return null
  return {
    court,
    insideKey: key,
    name: inside.name,
    would: inside.would,
    carrier: view,
    happened,
    texts: texts.map(({ bill, of, sections, says }) => {
      const now = view.now.texts.find(text => text.bill === bill)
      return {
        bill,
        of,
        says,
        sections,
        passed: now?.passed ?? null,
        posted: now?.posted ?? filed.get(bill)?.dates?.[0]?.slice(0, 10) ?? null
      }
    }),
    parts,
    before: inside.before.map(link),
    laws: await lawsOfInside(key, [
      happened.share.version,
      ...texts.map(({ bill }) => bill)
    ]),
    neighbors,
    origins: await loadOrigins(
      court,
      Object.fromEntries(texts.map(({ bill, sections }) => [bill, sections]))
    )
  }
}
