import { committeeSessions, hasPage, isTemporary, mayHavePage } from "./pages"

const record = (over: Partial<Parameters<typeof hasPage>[0]> = {}) => ({
  court: 194,
  code: "J28",
  fetchedAt: "2026-12-28T09:00:00Z",
  billCount: 3,
  ...over
})
const NEWEST = "2026-12-28T09:05:00Z"

describe("which committees have a page", () => {
  it("is every committee with bills", () => {
    expect(hasPage(record(), NEWEST)).toBe(true)
    expect(hasPage(record({ code: "H34" }), NEWEST)).toBe(true)
  })

  it("leaves out a committee with no bills", () => {
    expect(hasPage(record({ billCount: 0 }), NEWEST)).toBe(false)
  })

  it("leaves out temporary and special joint committees", () => {
    for (const code of ["TH34", "TS30", "TS10", "SJ42"]) {
      expect(isTemporary(code)).toBe(true)
      expect(hasPage(record({ code }), NEWEST)).toBe(false)
      expect(mayHavePage(194, code)).toBe(false)
    }
    expect(isTemporary("S30")).toBe(false)
  })

  it("leaves out a record the Legislature has stopped listing", () => {
    const stale = record({ code: "J99", fetchedAt: "2025-06-27T09:00:00Z" })
    expect(hasPage(stale, NEWEST)).toBe(false)
    // One the day's reading missed is still listed.
    const missed = record({ fetchedAt: "2026-12-20T09:00:00Z" })
    expect(hasPage(missed, NEWEST)).toBe(true)
  })

  it("leaves out the two replaced in 2025, in that session alone", () => {
    expect(mayHavePage(194, "J38")).toBe(false)
    expect(mayHavePage(194, "J44")).toBe(false)
    expect(mayHavePage(194, "J45")).toBe(true)
    expect(mayHavePage(194, "J46")).toBe(true)
  })

  it("has none for sessions before the issues'", () => {
    expect(committeeSessions).toContain(194)
    expect(mayHavePage(193, "J28")).toBe(false)
    expect(hasPage(record({ court: 193 }), NEWEST)).toBe(false)
  })
})
