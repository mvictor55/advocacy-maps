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

  it("names the session in the address only where it is not the newest", () => {
    expect(catalogHref(issueSessions[0])).toBe("/issues")
    expect(catalogHref(193, { q: "rent" })).toBe("/issues?session=193&q=rent")
    expect(catalogHref(issueSessions[0], { hash: "topic-work" })).toBe(
      "/issues#topic-work"
    )
  })
})
