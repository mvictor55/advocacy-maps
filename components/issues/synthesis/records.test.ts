import { allRecords, synthesisFor } from "./index"

describe("synthesis records", () => {
  it("finds a thread's record, and none where there is none", () => {
    expect(synthesisFor(194, 5162, "S867")?.version).toBe(2)
    expect(synthesisFor(194, 5162, "H1")).toBeNull()
  })

  it.each(allRecords())("%s keeps the method's rules", (_key, record) => {
    const { coverage } = record
    // Every speaker read has a side, and each side is known one way.
    expect(
      coverage.support + coverage.oppose + coverage.neutral + coverage.unclear
    ).toBe(coverage.speakers)
    expect(coverage.stated + coverage.inferred).toBe(coverage.speakers)
    expect(record.speakers.reduce((n, s) => n + s.count, 0)).toBe(
      coverage.speakers
    )
    // An overview is three lines at most.
    expect(record.overview.length).toBeLessThanOrEqual(3)

    // Every sentence cites the moments it rests on.
    const cited = [
      record.places,
      record.organized,
      ...record.arguments,
      ...record.alsoRaised,
      ...record.commonGround,
      ...record.cruxes.flatMap(c => c.views),
      ...record.claims
    ]
    for (const sentence of cited) {
      expect(sentence.text).not.toBe("")
      expect(sentence.at.length).toBeGreaterThan(0)
      sentence.at.forEach(at => expect(at).toBeGreaterThan(0))
    }
    // An argument is made by no more speakers than were read, and has a
    // moment for each speaker counted.
    for (const argument of record.arguments) {
      expect(argument.speakers).toBeLessThanOrEqual(coverage.speakers)
      expect(argument.at.length).toBeGreaterThanOrEqual(argument.speakers)
    }
    // The most widely made come first.
    const breadth = record.arguments.map(a => a.speakers)
    expect(breadth).toEqual([...breadth].sort((a, b) => b - a))
    // A crux is a question with at least two views and a way to settle it.
    for (const crux of record.cruxes) {
      expect(crux.question.trim().endsWith("?")).toBe(true)
      expect(crux.views.length).toBeGreaterThanOrEqual(2)
      expect(crux.wouldSettle).not.toBe("")
    }
    // Unsigned until a person has checked it.
    expect(record.signedOff).toBeNull()
  })
})
