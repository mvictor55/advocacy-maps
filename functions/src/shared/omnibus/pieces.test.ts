import { isSkipped, howMuch, pieceKey, piecesOf } from "./pieces"

const keys = (text: string) => piecesOf(text).map(pieceKey)
const count = (small: string, big: string) => {
  const { found, of } = howMuch(small, big)
  return [found.length, of]
}
const words = (from: number, count: number) =>
  Array.from({ length: count }, (_, i) => `word${from + i}`).join(" ")

describe("a bill's sections", () => {
  it("are its own, or those of a law that one of them writes", () => {
    expect(
      keys(
        [
          "SECTION 1. The General Laws are hereby amended by inserting after chapter 9 the following chapter:-",
          "Section 1. In this chapter a pond is any standing water.",
          "Section 2. Every pond shall have a fence. Section 3. The department shall keep a list of ponds.",
          "SECTION 2. Section 4 of chapter 8 is hereby repealed."
        ].join("\n")
      )
    ).toEqual(["1:1", "1:2", "1:3", "2"])
  })

  it("are skipped whole where they only say when, or only borrow money", () => {
    for (const text of [
      "This act shall take effect on January 1, 2027.",
      "Sections 63 and 64 shall take effect 1 year after the effective date of this act.",
      "To meet the expenditures necessary in carrying out section 2, the state treasurer shall, upon request of the governor, issue and sell bonds of the commonwealth in an amount not exceeding $400,000,000."
    ])
      expect([text, isSkipped(text)]).toEqual([text, true])
    for (const text of [
      "Every pond shall have a fence.",
      // A day, and bonds, written into the law.
      "Section 9 of chapter 12 is hereby amended by adding the following: This section shall take effect on January 1, 2027.",
      "Chapter 29 is hereby amended by inserting after section 60 the following section:- Section 60F. The state treasurer may issue and sell bonds of the commonwealth for ponds.",
      // The lead of a list of sums does not borrow.
      "To provide for a program of ponds, the sums set forth in section 2 are hereby made available."
    ])
      expect([text, isSkipped(text)]).toEqual([text, false])
  })
})

describe("how much of one bill is in another", () => {
  it("counts a section with at least 80% of its words the same", () => {
    const own = `SECTION 1. ${words(0, 100)}`
    const with_ = (same: number) =>
      `SECTION 7. ${words(0, same)} ${words(1000, 100 - same)}`
    expect(count(own, with_(81))).toEqual([1, 1])
    expect(count(own, with_(78))).toEqual([0, 1])
  })

  it("counts every word, in order, as twice the shared by the words of both", () => {
    const own = `SECTION 1. ${words(0, 80)}`
    // 80 shared of 80 and 120: 160 / 200, and of 80 and 121: under 80%.
    expect(count(own, `SECTION 1. ${words(0, 120)}`)).toEqual([1, 1])
    expect(count(own, `SECTION 1. ${words(0, 121)}`)).toEqual([0, 1])
    const turned = words(0, 80).split(" ").reverse().join(" ")
    expect(count(own, `SECTION 1. ${turned}`)).toEqual([0, 1])
  })

  it("matches short sections by the usual words, which is left to AI", () => {
    const change = (section: string, out: string, into: string) =>
      `SECTION 1. Section ${section} of chapter 12 of the General Laws, as appearing in the 2022 Official Edition, is hereby amended by striking out, in line 3, the word “${out}” and inserting in place thereof the following word:- ${into}.`
    expect(
      count(change("9", "two", "three"), change("11", "may", "shall"))
    ).toEqual([1, 1])
  })

  it("uses no section twice", () => {
    const fence = `SECTION 1. ${words(0, 60)}`
    expect(count(`${fence}\n${fence.replace("1.", "2.")}`, fence)).toEqual([
      1, 2
    ])
  })
})
