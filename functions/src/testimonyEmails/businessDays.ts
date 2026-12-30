/** The Commonwealth's working days. Pure. */

import { DateTime } from "luxon"

const zone = "America/New_York"

/** The `n`th of a weekday in a month, Monday being 1. */
const nth = (year: number, month: number, weekday: number, n: number) => {
  const first = DateTime.fromObject({ year, month, day: 1 }, { zone })
  return first.plus({ days: ((weekday - first.weekday + 7) % 7) + 7 * (n - 1) })
}

/** The state's legal holidays (General Laws chapter 4, section 7). One that
 * falls on a Sunday is kept on the Monday. */
function holidays(year: number): string[] {
  const fixed = [
    [1, 1],
    [6, 19],
    [7, 4],
    [11, 11],
    [12, 25]
  ].map(([month, day]) => {
    const date = DateTime.fromObject({ year, month, day }, { zone })
    return date.weekday === 7 ? date.plus({ days: 1 }) : date
  })
  const lastOfMay = DateTime.fromObject({ year, month: 5, day: 31 }, { zone })
  return [
    ...fixed,
    nth(year, 1, 1, 3), // Martin Luther King Day
    nth(year, 2, 1, 3), // Presidents' Day
    nth(year, 4, 1, 3), // Patriots' Day
    lastOfMay.minus({ days: lastOfMay.weekday - 1 }), // Memorial Day
    nth(year, 9, 1, 1), // Labor Day
    nth(year, 10, 1, 2), // Columbus Day
    nth(year, 11, 4, 4) // Thanksgiving
  ].map(d => d.toISODate()!)
}

export const isBusinessDay = (day: DateTime) =>
  day.weekday <= 5 && !holidays(day.year).includes(day.toISODate()!)

/** When a hearing's summary goes to its committee: 9 a.m. on the last business
 * day before the day of the hearing or of its notice's deadline, whichever
 * is first. All in milliseconds. */
export function summaryTime(hearingAt: number, deadline = hearingAt): number {
  let day = DateTime.fromMillis(Math.min(hearingAt, deadline), { zone })
    .startOf("day")
    .minus({ days: 1 })
  while (!isBusinessDay(day)) day = day.minus({ days: 1 })
  return day.set({ hour: 9 }).toMillis()
}
