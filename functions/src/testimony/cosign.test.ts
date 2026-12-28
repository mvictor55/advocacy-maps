import {
  cosignRefusal,
  cosignScopeRefusal,
  inTestimonySearch,
  targetNoun
} from "./cosign"

describe("cosignScopeRefusal", () => {
  it("always allows a cosign of conference testimony", () => {
    expect(cosignScopeRefusal("conference", false)).toBeUndefined()
    expect(cosignScopeRefusal("conference", true)).toBeUndefined()
  })

  it("refuses a cosign of bill testimony while the switch is off", () => {
    expect(cosignScopeRefusal("bill", false)).toBe(
      "Only conference testimony can be cosigned"
    )
  })

  it("allows a cosign of bill testimony once the switch is on", () => {
    expect(cosignScopeRefusal("bill", true)).toBeUndefined()
  })

  it("never allows a cosign of ballot question testimony", () => {
    expect(cosignScopeRefusal("ballotQuestion", false)).toBe(
      "Only conference testimony can be cosigned"
    )
    expect(cosignScopeRefusal("ballotQuestion", true)).toBe(
      "Only testimony on a bill or a conference can be cosigned"
    )
  })
})

describe("targetNoun", () => {
  it("names each kind of target in plain words", () => {
    expect(targetNoun("bill")).toBe("bill")
    expect(targetNoun("conference")).toBe("conference")
    expect(targetNoun("ballotQuestion")).toBe("ballot question")
  })
})

describe("cosignRefusal on bill testimony", () => {
  const parent = { authorUid: "author-1", authorRole: "user" as const }

  it("allows someone else's testimony", () => {
    expect(cosignRefusal("reader-1", parent)).toBeUndefined()
  })

  it("refuses the reader's own testimony, a cosign and a legislator's", () => {
    expect(cosignRefusal("author-1", parent)).toBe(
      "You cannot cosign your own testimony"
    )
    expect(cosignRefusal("reader-1", { ...parent, cosignOfId: "t-1" })).toBe(
      "A cosign cannot be cosigned"
    )
    expect(
      cosignRefusal("reader-1", { ...parent, authorRole: "legislator" })
    ).toBe("A legislator's testimony cannot be cosigned")
  })
})

describe("inTestimonySearch", () => {
  it("indexes testimony on a bill", () => {
    expect(inTestimonySearch({})).toBe(true)
    expect(
      inTestimonySearch({
        ballotQuestionId: null,
        conferenceId: null,
        cosignOfId: null
      })
    ).toBe(true)
  })

  it("leaves out ballot question and conference testimony", () => {
    expect(inTestimonySearch({ ballotQuestionId: "25-14" })).toBe(false)
    expect(inTestimonySearch({ conferenceId: "c-1" })).toBe(false)
  })

  it("leaves out a cosign, with or without a note", () => {
    expect(inTestimonySearch({ cosignOfId: "t-1" })).toBe(false)
  })
})
