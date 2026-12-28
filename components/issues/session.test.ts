import {
  catalogHref,
  issueSessions,
  lastDayOf,
  sessionOver,
  sessionYears
} from "./session"

describe("sessions", () => {
  it("ends a session the day before the first Wednesday of January", () => {
    expect(lastDayOf(194)?.toISODate()).toBe("2027-01-05")
    expect(lastDayOf(193)?.toISODate()).toBe("2024-12-31")
    expect(lastDayOf(192)?.toISODate()).toBe("2023-01-03")
    expect(lastDayOf(150)).toBeNull()
  })

  it("is over from the first minute of the next session, in Boston", () => {
    expect(sessionOver(194, Date.parse("2027-01-05T23:59:00-05:00"))).toBe(
      false
    )
    expect(sessionOver(194, Date.parse("2027-01-06T00:00:00-05:00"))).toBe(true)
  })

  it("names a session by its years", () => {
    expect(sessionYears(194)).toBe("2025–2026")
  })

  it("has issue pages from the 194th on", () => {
    expect(issueSessions).toContain(194)
    expect(issueSessions).not.toContain(193)
  })

  // Whether the newest session is named depends on how many there are:
  // opening.test.ts has both cases, with the sessions set for each.
  it("names a session in the address, with what was searched for", () => {
    expect(catalogHref(193, { q: "rent" })).toBe("/issues?session=193&q=rent")
    expect(catalogHref(193, { hash: "topic-work" })).toBe(
      "/issues?session=193#topic-work"
    )
  })
})
