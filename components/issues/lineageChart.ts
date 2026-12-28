import { oneLineActionText } from "../bill/v2/actionText"
import type { DatedAction } from "./journey"
import { lineageRefs, sendsOn } from "./threads"

/**
 * A thread drawn over time: a row for each bill number, as long as its
 * record runs, and a tie wherever one bill's record names another as
 * lineage does (threads.ts), on the day it does.
 *
 * Nothing is worked out but where things sit. A row runs from a bill's
 * first recorded action to its last. A tie's direction is the record's own:
 * a line that sends its bill on ("see S3116") points to the bill it names,
 * and one that says where its bill came from ("New draft of S867") points
 * back to its bill. Where two records point at each other (a chamber
 * substituting its text for the other's bill), the tie points to the bill
 * that came later, and has no direction where both began the same day.
 */

export type ChartRow = {
  id: string
  /** Whether the bill was on the hearing's agenda. */
  heard: boolean
  /** The days of its first and last recorded actions; null where MAPLE has
   * no history for it. */
  start: string | null
  end: string | null
}

export type ChartTie = {
  /** The day of the line that makes it; null where the line has none. */
  date: string | null
  from: string
  to: string
  /** The line, as recorded. */
  action: string
  /** False where the record gives the tie no direction. */
  directed: boolean
}

export type LineageChart = {
  rows: ChartRow[]
  ties: ChartTie[]
  /** The days the chart runs between. */
  from: string
  to: string
}

const day = (date: string | null) =>
  /^\d{4}-\d{2}-\d{2}/.exec(date ?? "")?.[0] ?? null

/**
 * The chart of a thread's bills, in the order given: the heard bills, then
 * the later numbers. Null where no bill has a dated history to draw.
 */
export function lineageChartOf(
  bills: { id: string; heard: boolean; history: DatedAction[] }[]
): LineageChart | null {
  const members = new Set(bills.map(b => b.id))
  const rows: ChartRow[] = bills.map(bill => {
    const days = bill.history.flatMap(h => day(h.date) ?? []).sort()
    return {
      id: bill.id,
      heard: bill.heard,
      start: days[0] ?? null,
      end: days[days.length - 1] ?? null
    }
  })
  const began = new Map(rows.map(r => [r.id, r.start]))

  // Each pair of bills is tied once, on the earliest day a record ties them.
  type Seen = { date: string | null; action: string; ways: Set<string> }
  const seen = new Map<string, Seen>()
  for (const bill of bills) {
    for (const line of bill.history) {
      const text = oneLineActionText(line.action)
      for (const ref of lineageRefs(text)) {
        if (ref === bill.id || !members.has(ref)) continue
        const [from, to] = sendsOn(text) ? [bill.id, ref] : [ref, bill.id]
        const key = [bill.id, ref].sort().join("|")
        const date = day(line.date)
        const tie = seen.get(key)
        if (!tie) seen.set(key, { date, action: text, ways: new Set([from]) })
        else {
          tie.ways.add(from)
          if (date && (!tie.date || date < tie.date)) {
            tie.date = date
            tie.action = text
          }
        }
      }
    }
  }

  const ties: ChartTie[] = [...seen].map(([key, tie]) => {
    const [a, b] = key.split("|")
    if (tie.ways.size === 1) {
      const from = [...tie.ways][0]
      return { ...pick(tie), from, to: from === a ? b : a, directed: true }
    }
    // The records point at each other: the later bill is where it went.
    const [first, second] = [began.get(a) ?? "", began.get(b) ?? ""]
    if (first === second)
      return { ...pick(tie), from: a, to: b, directed: false }
    return first < second
      ? { ...pick(tie), from: a, to: b, directed: true }
      : { ...pick(tie), from: b, to: a, directed: true }
  })
  ties.sort(
    (x, y) =>
      (x.date ?? "9999").localeCompare(y.date ?? "9999") ||
      x.from.localeCompare(y.from) ||
      x.to.localeCompare(y.to)
  )

  const days = [
    ...rows.flatMap(r => [r.start, r.end]),
    ...ties.map(t => t.date)
  ]
    .filter((d): d is string => d !== null)
    .sort()
  if (days.length === 0) return null
  return { rows, ties, from: days[0], to: days[days.length - 1] }
}

const pick = (tie: { date: string | null; action: string }) => ({
  date: tie.date,
  action: tie.action
})

const time = (iso: string) =>
  Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10))

/** A day the chart marks, and where it sits across it, from 0 to 1. */
export type ChartKnot = { date: string; at: number }

/** The least room between two marked days, however close they fell. */
const ROOM = 0.12
/** The share of the chart's width that room may take in all. */
const ROOM_IN_ALL = 0.6

/**
 * Where days sit across the chart. Time runs left to right, but not evenly:
 * a proposal waits for months and then changes number three times in a
 * week, and a chart true to the calendar would draw that week as a hair.
 * So each day something moved (a tie's day, the days the chart begins and
 * ends, and any day in `marks`, such as the hearing's) is given room of its
 * own, and the rest of the width goes to the time between them. Every
 * marked day is labelled with its date, which is what says how long a wait
 * was.
 */
export function scaleOf(
  chart: Pick<LineageChart, "from" | "to" | "ties">,
  marks: string[] = []
): { knots: ChartKnot[]; place: (date: string) => number } {
  const dates = Array.from(
    new Set([
      chart.from,
      chart.to,
      ...chart.ties.flatMap(t => t.date ?? []),
      ...marks
    ])
  ).sort()
  if (dates.length === 1)
    return { knots: [{ date: dates[0], at: 0.5 }], place: () => 0.5 }

  const first = time(dates[0])
  const span = time(dates[dates.length - 1]) - first
  const room = Math.min(ROOM, ROOM_IN_ALL / (dates.length - 1))
  const rest = 1 - room * (dates.length - 1)
  const knots = dates.map((date, k) => ({
    date,
    at: k * room + (rest * (time(date) - first)) / span
  }))

  const place = (date: string) => {
    const at = time(date)
    if (at <= first) return 0
    for (let k = 1; k < knots.length; k++) {
      const [a, b] = [knots[k - 1], knots[k]]
      if (at <= time(b.date)) {
        const share = (at - time(a.date)) / (time(b.date) - time(a.date))
        return a.at + (b.at - a.at) * share
      }
    }
    return 1
  }
  return { knots, place }
}

/** The width a marked day is sure of on a phone, and the least the days run
 * across in all, in px at the browser's usual text size. LineagePicture.tsx
 * sets both, in rem. */
export const DAY_ON_PHONE = 30
export const LEAST_ACROSS = 160
/** What a date takes at the size the chart sets it, with its year and
 * without ("Sep 30, 2026", "Sep 30"), and the least room between two. */
const DATED = 80
const DATED_SHORT = 44
const BETWEEN = 8

/** A day a phone labels, and whether its date needs its year. */
export type LabelledDay = ChartKnot & { year: boolean }

/**
 * The marked days a phone has room to label on one line. A wider screen
 * labels every one, on three lines turn about; on a phone, where the days
 * are a thumb's width apart, that reads as a jumble. So the first and last
 * days are labelled always, which say how long it all took; then any day in
 * `marks` (the hearing's), then each other day from the left, wherever its
 * date clears those already chosen at the narrowest the chart is drawn. A
 * date sits over its day's line and inside the chart: flush left on the
 * first day, flush right on the last, and by degrees between.
 *
 * The first day's date has its year, and so has a day in any other year.
 */
export function daysOnOneLine(
  knots: ChartKnot[],
  marks: string[] = []
): LabelledDay[] {
  const across = Math.max(knots.length * DAY_ON_PHONE, LEAST_ACROSS)
  const days = knots.map((knot, i) => {
    const year = i === 0 || knot.date.slice(0, 4) !== knots[0].date.slice(0, 4)
    const takes = year ? DATED : DATED_SHORT
    const left = knot.at * (across - takes)
    return { knot, year, left, right: left + takes }
  })
  const ends = [days[0], ...days.slice(1).slice(-1)]
  const between = days.slice(1, -1)
  const chosen = [...ends]
  for (const day of [
    ...between.filter(d => marks.includes(d.knot.date)),
    ...between.filter(d => !marks.includes(d.knot.date))
  ]) {
    const clear = chosen.every(
      c => day.right + BETWEEN <= c.left || c.right + BETWEEN <= day.left
    )
    if (clear) chosen.push(day)
  }
  return days
    .filter(day => chosen.includes(day))
    .map(({ knot, year }) => ({ ...knot, year }))
}
