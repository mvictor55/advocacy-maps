import { markTerms, matches, searchTerms, snippet } from "./search"

describe("searchTerms", () => {
  it("reads words and quoted phrases, lowercased", () => {
    expect(searchTerms('Dental "health centers" 340B')).toEqual([
      "dental",
      "health centers",
      "340b"
    ])
  })

  it("drops single letters but keeps digits, and stops at eight", () => {
    expect(searchTerms("a 5 of")).toEqual(["5", "of"])
    expect(searchTerms("aa bb cc dd ee ff gg hh ii jj")).toHaveLength(8)
    expect(searchTerms("   ")).toEqual([])
  })
})

describe("matches", () => {
  it("needs every term, in any letter case", () => {
    expect(
      matches("Community Health Centers train nurses", ["health", "nurses"])
    ).toBe(true)
    expect(matches("Community Health Centers", ["health", "nurses"])).toBe(
      false
    )
    expect(matches("anything", [])).toBe(false)
  })
})

describe("markTerms", () => {
  it("cuts a paragraph at each term, keeping its own letter case", () => {
    expect(markTerms("Health centers and health plans", ["health"])).toEqual([
      { text: "Health", hit: true },
      { text: " centers and ", hit: false },
      { text: "health", hit: true },
      { text: " plans", hit: false }
    ])
  })

  it("treats a term's punctuation as text", () => {
    expect(markTerms("costs (net) rose", ["(net)"])).toEqual([
      { text: "costs ", hit: false },
      { text: "(net)", hit: true },
      { text: " rose", hit: false }
    ])
  })
})

describe("snippet", () => {
  it("leaves a short paragraph whole", () => {
    expect(snippet("A short remark.", ["short"])).toBe("A short remark.")
  })

  it("shows the stretch around the first match of a long one", () => {
    const text = `${"before ".repeat(
      60
    )}the residency program ${"after ".repeat(60)}`
    const out = snippet(text, ["residency"])
    expect(out).toContain("residency program")
    expect(out.startsWith("… ")).toBe(true)
    expect(out.endsWith(" …")).toBe(true)
    expect(out.length).toBeLessThan(360)
  })
})
