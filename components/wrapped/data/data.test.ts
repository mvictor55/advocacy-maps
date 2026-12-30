import { LAW_TYPES } from "../types"
import { sessionLawData, wrappedCourts } from "."

describe.each(wrappedCourts)("session law data for court %i", court => {
  const data = sessionLawData(court)!

  it("has every chapter of each year once, in order, with no gaps", () => {
    const years = Array.from(new Set(data.laws.map(l => l.year)))
    for (const year of years) {
      const chapters = data.laws
        .filter(l => l.year === year)
        .map(l => l.chapter)
      expect(chapters).toEqual(chapters.map((_, i) => i + 1))
    }
  })

  it("gives each law a valid date, a known type and a title", () => {
    for (const law of data.laws) {
      expect(law.approved).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(Number.isNaN(Date.parse(law.approved))).toBe(false)
      expect(LAW_TYPES).toContain(law.type)
      expect(law.title.trim()).not.toBe("")
      if (law.type !== "local") expect(law.places).toEqual([])
    }
  })

  it("names the bill behind each law, among the numbers tied to it", () => {
    for (const law of data.laws) {
      expect(law.bill).toMatch(/^[HS]\d+$/)
      expect(law.numbers).toContain(law.bill)
      expect(new Set(law.numbers).size).toBe(law.numbers.length)
      expect(law.filed <= law.approved).toBe(true)
    }
    const bills = data.laws.map(l => l.bill)
    expect(new Set(bills).size).toBe(bills.length)
  })

  it("keeps the names of people a law is about out of its title", () => {
    const named =
      /sick leave bank for (?!(an?|one|[\w' ]+) employee)|maximum age requirement for police officers? (for )?[A-Z]|continue the employment of .*[A-Z][a-z]+ [A-Z]/
    for (const law of data.laws) {
      expect(law.title).not.toMatch(named)
      if (law.type === "employee") expect(law.person).toBe(true)
    }
  })

  it("names every place in its law's title, but for the few that don't", () => {
    // Two titles name a park and a pair of brooks, and not their cities.
    const silent = ["2026-70", "2026-145"]
    for (const law of data.laws)
      if (!law.person && !silent.includes(`${law.year}-${law.chapter}`))
        for (const place of law.places)
          expect(law.title.toLowerCase()).toContain(place.toLowerCase())
  })

  it("lists budgets whose sections run forward", () => {
    for (const b of data.budgets)
      expect(b.lastSection).toBeGreaterThan(b.firstSection)
  })
})
