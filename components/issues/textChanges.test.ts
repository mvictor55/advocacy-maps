import { compareTexts, sectionsOf, wordChanges } from "./textChanges"

const earlier = `
  SECTION 1. Chapter 21 of the General Laws is hereby amended by inserting
  after section 5 the following section:-
  Section 5A. Every pond shall be fenced on all four sides by its owner.
  SECTION 2. The department shall report on pond fences every year to the
  clerks of the house and senate.
  SECTION 3. This act shall take effect on January 1, 2027.
`
const later = `
  HOUSE . . . No. 90
  SECTION 1. The department shall publish a list of every pond in the
  commonwealth and its owner of record on its website.
  SECTION 2. Chapter 21 of the General Laws is hereby amended by inserting
  after section 5 the following section:-
  Section 5A. Every pond shall be fenced on at least three sides by its owner or lessee.
  SECTION 3. The department shall report on pond fences every year to the
  clerks of the house and senate.
`

describe("sectionsOf", () => {
  it("splits a bill at its numbered sections, not at a statute's quoted ones", () => {
    const sections = sectionsOf(earlier)
    expect(sections.map(s => s.number)).toEqual(["1", "2", "3"])
    expect(sections[0].text).toContain("Section 5A. Every pond")
    expect(sections[2].text).toBe(
      "This act shall take effect on January 1, 2027."
    )
  })

  it("leaves out what comes before the first section, and reads a text with none as one", () => {
    expect(sectionsOf(later)[0].text).toMatch(/^The department shall publish/)
    expect(sectionsOf("Resolved, that ponds are good.")).toEqual([
      { number: "", text: "Resolved, that ponds are good." }
    ])
    expect(sectionsOf("  ")).toEqual([])
  })

  it("reads a section numbered with a letter", () => {
    expect(
      sectionsOf("SECTION 2A. One. SECTION 2B. Two.").map(s => s.number)
    ).toEqual(["2A", "2B"])
  })
})

describe("compareTexts", () => {
  const compared = compareTexts(earlier, later)

  it("matches renumbered sections by their wording", () => {
    expect(compared.changes).toEqual([
      { kind: "new", to: 0 },
      { kind: "changed", to: 1, from: 0 },
      { kind: "same", to: 2, from: 1 },
      { kind: "removed", from: 2 }
    ])
    expect(compared.counts).toEqual({
      same: 1,
      changed: 1,
      added: 1,
      removed: 1
    })
  })

  it("counts each text's words, sections only", () => {
    expect(compared.words.from).toBeGreaterThan(40)
    expect(compared.words.to).toBeGreaterThan(compared.words.from)
  })

  it("finds nothing changed between a text and itself, and everything new against nothing", () => {
    expect(compareTexts(earlier, earlier).counts).toEqual({
      same: 3,
      changed: 0,
      added: 0,
      removed: 0
    })
    expect(compareTexts("", earlier).counts).toEqual({
      same: 0,
      changed: 0,
      added: 3,
      removed: 0
    })
  })

  it("matches one to one: a section copied twice is the same once and new once", () => {
    const twice = compareTexts(
      "SECTION 1. Every pond shall be fenced on all four sides.",
      "SECTION 1. Every pond shall be fenced on all four sides. SECTION 2. Every pond shall be fenced on all four sides."
    )
    expect(twice.counts).toEqual({ same: 1, changed: 0, added: 1, removed: 0 })
  })
})

describe("wordChanges", () => {
  it("marks the words only one text has", () => {
    const parts = wordChanges(
      "fenced on all four sides by its owner",
      "fenced on at least three sides by its owner or lessee"
    )
    expect(
      parts.filter(p => p.kind === "removed").map(p => p.text.trim())
    ).toEqual(expect.arrayContaining(["four"]))
    expect(
      parts
        .filter(p => p.kind !== "removed")
        .map(p => p.text)
        .join("")
    ).toBe("fenced on at least three sides by its owner or lessee")
    expect(
      parts
        .filter(p => p.kind !== "added")
        .map(p => p.text)
        .join("")
    ).toBe("fenced on all four sides by its owner")
  })
  it("marks two long texts with little in common, and soon", () => {
    const text = (word: string, from: number) =>
      Array.from({ length: 9000 }, (_, i) =>
        // A run of words both have, now and then, among their own.
        i % 300 < 10 ? `shared${i}` : `${word}${(i * 7919 + from) % 5000}`
      ).join(" ")
    const [was, is] = [text("pond", 1), text("lake", 2)]
    const start = Date.now()
    const parts = wordChanges(was, is)
    expect(Date.now() - start).toBeLessThan(3000)
    const without = (kind: string) =>
      parts
        .filter(p => p.kind !== kind)
        .map(p => p.text)
        .join("")
    expect(without("removed")).toBe(is)
    expect(without("added")).toBe(was)
    expect(
      parts.filter(p => p.kind === "kept" && p.text.includes("shared300 "))
    ).toHaveLength(1)
  })
})
