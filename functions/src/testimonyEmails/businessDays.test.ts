import { DateTime } from "luxon"
import { isBusinessDay, summaryTime } from "./businessDays"

const at = (iso: string) =>
  DateTime.fromISO(iso, { zone: "America/New_York" }).toMillis()
const when = (hearing: string, deadline?: string) =>
  DateTime.fromMillis(
    summaryTime(at(hearing), deadline ? at(deadline) : undefined),
    { zone: "America/New_York" }
  ).toFormat("ccc yyyy-MM-dd HH:mm")

describe("when a hearing's summary goes", () => {
  it("is 9 a.m. the day before, whatever the hour of the hearing", () => {
    expect(when("2031-05-14T10:00")).toBe("Tue 2031-05-13 09:00")
    expect(when("2031-05-14T08:00")).toBe("Tue 2031-05-13 09:00")
    expect(when("2031-05-14T17:30")).toBe("Tue 2031-05-13 09:00")
  })
  it("is the Friday before a Monday, and skips the state's holidays", () => {
    expect(when("2031-05-12T10:00")).toBe("Fri 2031-05-09 09:00")
    // Patriots' Day, Monday April 21, 2031.
    expect(when("2031-04-22T10:00")).toBe("Fri 2031-04-18 09:00")
    // New Year's Day 2034 is a Sunday, kept on the Monday.
    expect(when("2034-01-03T10:00")).toBe("Fri 2033-12-30 09:00")
  })
  it("goes by the deadline where that is first", () => {
    expect(when("2031-05-16T10:00", "2031-05-14T12:00")).toBe(
      "Tue 2031-05-13 09:00"
    )
    expect(when("2031-05-16T10:00", "2031-05-23T17:00")).toBe(
      "Thu 2031-05-15 09:00"
    )
  })
  it("keeps 9 a.m. across a clock change", () => {
    expect(when("2031-03-10T10:00")).toBe("Fri 2031-03-07 09:00")
    expect(when("2031-11-03T10:00")).toBe("Fri 2031-10-31 09:00")
  })
})

it("knows the state's holidays", () => {
  for (const day of [
    "2026-01-01",
    "2026-01-19",
    "2026-02-16",
    "2026-04-20",
    "2026-05-25",
    "2026-06-19",
    "2027-07-05",
    "2026-09-07",
    "2026-10-12",
    "2026-11-11",
    "2026-11-26",
    "2026-12-25"
  ])
    expect([day, isBusinessDay(DateTime.fromISO(day))]).toEqual([day, false])
  expect(isBusinessDay(DateTime.fromISO("2026-12-24"))).toBe(true)
})
