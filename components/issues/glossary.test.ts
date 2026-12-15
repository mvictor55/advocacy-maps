import { splitTerms, TERM_IDS } from "./glossary"
import en from "../../public/locales/en/issues.json"

describe("splitTerms", () => {
  it("cuts a sentence at each term, keeping the legislature's wording", () => {
    expect(
      splitTerms(
        "Bill reported favorably by committee and referred to the committee on Senate Ways and Means"
      )
    ).toEqual([
      { text: "Bill " },
      { text: "reported favorably", term: "reportedFavorably" },
      { text: " by committee and referred to the committee on Senate " },
      { text: "Ways and Means", term: "waysAndMeans" }
    ])
  })

  it("reads the longer wording, not the shorter one inside it", () => {
    expect(
      splitTerms("Committee recommended ought NOT to pass").map(p => p.term)
    ).toEqual([undefined, "oughtNotToPass"])
    expect(
      splitTerms("Accompanied a new draft, see H5385").map(p => p.term)
    ).toEqual(["accompanied", undefined, "newDraft", undefined])
  })

  it("explains each term once across the sentences sharing a set", () => {
    const seen = new Set<string>()
    splitTerms("Accompanied a study order, see S2931", seen)
    expect(splitTerms("Accompanied a study order, see S2931", seen)).toEqual([
      { text: "Accompanied a study order, see S2931" }
    ])
  })

  it("leaves a sentence with no terms whole", () => {
    expect(splitTerms("Read second")).toEqual([{ text: "Read second" }])
    expect(splitTerms("")).toEqual([])
  })

  it("has a name and a definition for every term", () => {
    for (const id of TERM_IDS) {
      const entry = (
        en.glossary as Record<string, { term: string; def: string }>
      )[id]
      expect(entry?.term).toBeTruthy()
      expect(entry?.def).toBeTruthy()
    }
  })
})
