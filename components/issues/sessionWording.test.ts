import billPage from "../../public/locales/en/billPage.json"
import billStatus from "../../public/locales/en/billStatus.json"
import common from "../../public/locales/en/common.json"
import issues from "../../public/locales/en/issues.json"
import { sessionYears } from "./session"

/**
 * One name for a two-year term wherever a reader meets it: its years, as in
 * "2025–2026 session", read from the shared list of sessions.
 */
describe("the words for a session", () => {
  it("are its two years", () => {
    expect(sessionYears(194)).toBe("2025–2026")
    expect(sessionYears(193)).toBe("2023–2024")
  })

  it("are its number where its years are not on record", () => {
    expect(sessionYears(150)).toBe("150")
  })

  it("are what the bill and issue pages print, not the court's number", () => {
    const lines = [
      billPage.header.session,
      billPage.head.description,
      billPage.lobbying.notCovered,
      billPage.lobbying.partial,
      common.bill.old_session_years,
      issues.eyebrow,
      issues.money.eyebrow
    ]
    for (const line of lines) {
      expect(line).toContain("{{session}} session")
      expect(line).not.toMatch(/General Court|{{court/)
    }
    expect(common.bill.session).toBe("{{years}} session")
    expect(billStatus.stage.sessionEnded).not.toMatch(/General Court/)
  })
})
