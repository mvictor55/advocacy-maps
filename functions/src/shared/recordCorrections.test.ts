import {
  corrected,
  correctionOf,
  RECORD_CORRECTIONS
} from "./recordCorrections"

describe("the mistakes in the record that MAPLE puts right", () => {
  it("reads Newton's bond bill as a new draft of Newton's own bill", () => {
    const line = "New draft (Creem) of S3094"
    expect(corrected("S3249", line, ["S3094"])).toEqual(["S3092"])
    // However the record spaces it, and only on the bill it was made for.
    expect(correctionOf("S3249", ` New draft  (Creem) of S3094 `)?.means).toBe(
      "S3092"
    )
    expect(corrected("S3250", line, ["S3094"])).toEqual(["S3094"])
  })

  it("leaves another session's bill of the same number alone", () => {
    expect(corrected("S3249", "New draft of S3094", ["S3094"])).toEqual([
      "S3094"
    ])
  })

  it("each say why, for a reader, and who decided", () => {
    for (const { line, names, means, why, who, on } of RECORD_CORRECTIONS) {
      expect(line).toContain(names)
      expect(means).not.toBe(names)
      expect(why.length).toBeGreaterThan(40)
      // A name on GitHub, not a person's address.
      expect(who).toMatch(/^[\w-]+$/)
      expect(on).toMatch(/^\d{4}-\d\d-\d\d$/)
    }
  })
})
