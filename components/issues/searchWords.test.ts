import {
  hasWords,
  sameMeaning,
  searchesFor,
  typedWords,
  withoutSmallWords
} from "./searchWords"

describe("searchesFor", () => {
  it("looks for the words that mean the same, the words typed first", () => {
    expect(searchesFor("guns")).toEqual(["guns", "firearms", "firearm", "gun"])
    expect(searchesFor("Firearms")).toEqual([
      "firearms",
      "firearm",
      "gun",
      "guns"
    ])
    expect(searchesFor("renters")).toEqual([
      "renters",
      "tenants",
      "tenant",
      "renter"
    ])
    expect(searchesFor("tenants")).toContain("renters")
    expect(searchesFor("marijuana")).toContain("cannabis")
    expect(searchesFor("cannabis")).toContain("marijuana")
  })

  it("takes an everyday word to the words bills use, and not back", () => {
    expect(searchesFor("weed")).toEqual(["weed", "cannabis", "marijuana"])
    expect(searchesFor("cannabis")).not.toContain("weed")
    expect(searchesFor("daycare")).toEqual([
      "daycare",
      "childcare",
      "child care"
    ])
    expect(searchesFor("day care")).toEqual([
      "day care",
      "childcare",
      "child care"
    ])
    expect(searchesFor("child care")).toEqual(["child care", "childcare"])
  })

  it("swaps a word among others, and a phrase whole", () => {
    expect(searchesFor("gun safety")).toEqual([
      "gun safety",
      "firearms safety",
      "firearm safety",
      "guns safety"
    ])
    // "child" alone also means "children" and "kids"; inside "child care"
    // it is left alone.
    expect(searchesFor("child")).toEqual(["child", "children", "kids"])
    expect(searchesFor("child care costs")).toEqual([
      "child care costs",
      "childcare costs"
    ])
  })

  it("leaves out small words", () => {
    expect(searchesFor("the rent")).toEqual(["rent"])
    expect(searchesFor("Protect the tenants of a building")[0]).toBe(
      "protect tenants building"
    )
    expect(searchesFor("the")).toEqual([])
    expect(searchesFor("of the")).toEqual([])
    expect(searchesFor("   ")).toEqual([])
  })

  it("reads “the T” as the MBTA, not as the letter", () => {
    expect(searchesFor("the T")).toEqual(["mbta", "public transit"])
    expect(searchesFor("fares on the T")).toEqual([
      "fares",
      "fares mbta",
      "fares public transit"
    ])
    expect(searchesFor("T")).toEqual([])
  })

  it("keeps a bill number, typed any way", () => {
    expect(searchesFor("H 100")).toEqual(["h 100"])
    expect(searchesFor("H.100")).toEqual(["h.100"])
    expect(searchesFor("s5")).toEqual(["s5"])
  })

  it("makes no more than eight searches of one question", () => {
    expect(searchesFor("cars")).toHaveLength(8)
    expect(searchesFor("guns cars teachers")).toHaveLength(8)
    expect(searchesFor("guns cars teachers")[0]).toBe("guns cars teachers")
  })

  it("looks for a quoted phrase as it was typed", () => {
    expect(searchesFor(' "the T" ')).toEqual(['"the T"'])
  })
})

describe("sameMeaning", () => {
  it("is empty for words the list does not know", () => {
    expect(sameMeaning(["ponds"])).toEqual([])
    expect(sameMeaning([])).toEqual([])
  })
})

describe("typedWords and withoutSmallWords", () => {
  it("drops the punctuation around a word, and a letter on its own", () => {
    expect(typedWords("Renter's (rights), now!")).toEqual([
      "renter's",
      "rights",
      "now"
    ])
    expect(withoutSmallWords(["plan", "b", "for", "h", "100"])).toEqual([
      "plan",
      "h",
      "100"
    ])
  })
})

describe("hasWords", () => {
  const safety = "Public safety Law enforcement, firearms, fire safety"

  it("needs every word of one search, each at the start of a word", () => {
    expect(hasWords(safety, ["guns", "firearms"])).toBe(true)
    expect(hasWords(safety, ["fire law"])).toBe(true)
    expect(hasWords(safety, ["guns", "gun"])).toBe(false)
    expect(hasWords(safety, ["firearms taxes"])).toBe(false)
  })

  it("does not find a word inside another, or anything for no search", () => {
    expect(hasWords(safety, ["arms"])).toBe(false)
    expect(hasWords(safety, [])).toBe(false)
  })

  it("does not take “the T” for an issue with a “t” and a “the” in it", () => {
    const veterans = "Veterans Benefits, the National Guard, taxes"
    const transit = "Transportation Roads, public transit, licenses"
    expect(hasWords(veterans, searchesFor("the T"))).toBe(false)
    expect(hasWords(transit, searchesFor("the T"))).toBe(true)
  })
})
