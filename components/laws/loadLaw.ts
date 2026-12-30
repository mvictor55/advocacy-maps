import { moneyHref, threadHref } from "../issues/address"
import { Fields, readBillFields, toThreadBill } from "../issues/histories"
import { LineageChart, lineageChartOf } from "../issues/lineageChart"
import { maple } from "../links"
import { sessionLawData } from "../wrapped/data"
import { lawKey } from "../wrapped/stats"
import type { SessionLaw } from "../wrapped/types"
import { isWhole, lawPathOf, PathBill, PathStep } from "./lawPath"
import {
  isStatewide,
  LawPlace,
  LawRef,
  MANY,
  placeOfLaw,
  placesOfLaws
} from "./places"
import { LawSummary, summaryOf } from "./summaries"

export type LawPageProps = {
  court: number
  law: SessionLaw
  /** The day the Legislature's list of acts was read. */
  readOn: string
  place: LawPlace | typeof MANY | null
  /** What the act does, written from its own text; null where MAPLE has not
   * written that. */
  summary: LawSummary | null
  /** MAPLE's summary of the bill that became the law, in its place. */
  billSummary: string | null
  /** The steps to the law; null where the bills could not be read. */
  path: PathStep[] | null
  /** Whether the bills' records run to the last votes. */
  whole: boolean
  chart: LineageChart | null
  /** Where the law's bill is in the issue pages: its proposal's page, the page
   * of the budget and bond bills, or for a bill no committee heard, its own. */
  proposal: { href: string; to: "proposal" | "money" | "bill" }
  /** Other laws in the same part of the issue. */
  others: LawRef[]
}

const FIELDS = [
  "id",
  "content.Title",
  "content.PrimarySponsor.Name",
  "history",
  "summary"
]
const OTHERS = 6

const sponsorOf = (fields: Fields | undefined) =>
  fields?.content?.mapValue?.fields?.PrimarySponsor?.mapValue?.fields?.Name?.stringValue?.trim() ||
  null

/** The bills behind a law, as its path is told from them, and the summary of
 * the one that became it. */
async function readPathBills(court: number, law: SessionLaw) {
  const documents = await readBillFields(court, law.numbers, FIELDS)
  const found = new Map(
    documents.map(document => {
      const { id, title, actions, dates, branches } = toThreadBill(document)
      const bill: PathBill = {
        id,
        title,
        sponsor: sponsorOf(document.fields),
        history: actions.map((action, i) => ({
          action,
          date: dates?.[i] ?? null,
          branch: branches?.[i] ?? ""
        }))
      }
      return [id, { bill, summary: document.fields?.summary?.stringValue }]
    })
  )
  return {
    bills: law.numbers.flatMap(id => found.get(id)?.bill ?? []),
    summary: found.get(law.bill)?.summary?.trim() || null
  }
}

/** A law's page, by its address ("2026-113"). Null where the session made no
 * such law. */
export async function loadLawPage(
  court: number,
  act: string
): Promise<LawPageProps | null> {
  const data = sessionLawData(court)
  const law = data?.laws.find(l => lawKey(l) === act)
  if (!data || !law) return null
  const [place, summary, read, places] = await Promise.all([
    placeOfLaw(court, law),
    summaryOf(court, act),
    readPathBills(court, law).catch(e => {
      console.error(`Law ${court}/${act}: could not read its bills`, e)
      return null
    }),
    placesOfLaws(court, data.laws)
  ])
  const path = read && lawPathOf(law, read.bills)
  const chart =
    read &&
    lineageChartOf(
      // Oldest first, so that the picture reads down as the bill moved.
      [...read.bills]
        .sort((a, b) =>
          (a.history[0]?.date ?? "").localeCompare(b.history[0]?.date ?? "")
        )
        .map(bill => ({ id: bill.id, heard: false, history: bill.history }))
    )
  const heard = path?.some(step => step.kind === "hearing") ?? false
  const others = data.laws.filter(other => {
    const at = places[lawKey(other)]
    return (
      other !== law &&
      place &&
      place !== MANY &&
      at &&
      at !== MANY &&
      at.part === place.part &&
      at.issue === place.issue &&
      !other.person
    )
  })
  return {
    court,
    law,
    readOn: data.readOn,
    place,
    summary,
    // A summary of one person's bill names the person, and the page doesn't.
    billSummary: summary || law.person ? null : read?.summary ?? null,
    path,
    whole: path ? isWhole(law, path) : false,
    chart: chart && chart.ties.length > 0 ? chart : null,
    proposal:
      place === MANY
        ? { href: moneyHref(court), to: "money" }
        : place && heard
        ? {
            href: threadHref(court, place.issue, place.part, law.bill),
            to: "proposal"
          }
        : { href: maple.bill({ court, id: law.bill }), to: "bill" },
    // Statewide laws first, then the newest.
    others: others
      .sort(
        (a, b) =>
          Number(isStatewide(b)) - Number(isStatewide(a)) ||
          b.approved.localeCompare(a.approved)
      )
      .slice(0, OTHERS)
      .map(({ year, chapter, approved, title }) => ({
        year,
        chapter,
        approved,
        title
      }))
  }
}
