import {
  asksAi,
  howMuch,
  isSkipped,
  otherValues,
  pieceKey,
  piecesOf
} from "./pieces"

const keys = (text: string) => piecesOf(text).map(pieceKey)
const count = (small: string, big: string) => {
  const { found, of } = howMuch(small, big)
  return [found.length, of]
}
const words = (from: number, count: number) =>
  Array.from({ length: count }, (_, i) => `word${from + i}`).join(" ")
/** A section that changes a law, in the usual words. */
const change = (law: string, how: string) =>
  `SECTION 1. ${law}, as appearing in the 2024 Official Edition, is hereby amended by ${how}`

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
      "Section 190 is hereby repealed.",
      "To meet the expenditures necessary in carrying out section 2, the state treasurer shall, upon request of the governor, issue and sell bonds of the commonwealth in an amount not exceeding $400,000,000."
    ])
      expect([text, isSkipped(text)]).toEqual([text, true])
    for (const text of [
      "Every pond shall have a fence.",
      "Section 190 of chapter 12 is hereby repealed.",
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

  it("counts them in order, as twice the shared by the words of both", () => {
    const own = `SECTION 1. ${words(0, 80)}`
    // 80 shared of 80 and 120: 160 / 200, and of 80 and 121: under 80%.
    expect(count(own, `SECTION 1. ${words(0, 120)}`)).toEqual([1, 1])
    expect(count(own, `SECTION 1. ${words(0, 121)}`)).toEqual([0, 1])
    const turned = words(0, 80).split(" ").reverse().join(" ")
    expect(count(own, `SECTION 1. ${turned}`)).toEqual([0, 1])
  })

  it("goes by the law a section changes, and the words it strikes and adds", () => {
    const how =
      "striking out the word “two” and inserting the word “three ponds”."
    const own = change("Section 9 of chapter 12 of the General Laws", how)
    const same = change("Paragraph (a) of section 9 of chapter 12", how)
    expect(count(own, same)).toEqual([1, 1])
    // The same words in another law, and other words in the same.
    expect(count(own, change("Section 9 of chapter 13", how))).toEqual([0, 1])
    expect(
      count(
        own,
        change("Section 9 of chapter 12", "striking out the word “may”.")
      )
    ).toEqual([0, 1])
    // One of them names no law.
    expect(count(own, "SECTION 1. Two or three ponds.")).toEqual([0, 1])
  })

  it("doesn't mind the number that a new section or chapter gets", () => {
    const into = (chapter: string, number: string) =>
      change(
        `Chapter ${chapter} of the General Laws`,
        `inserting after section 2 the following section:- Section ${number}. Every pond shall have a fence.`
      )
    expect(count(into("12", "2A"), into("12", "2B"))).toEqual([1, 1])
    expect(count(into("12", "2A"), into("13", "2A"))).toEqual([0, 1])
  })

  it("matches two repeals of the same law", () => {
    const repeal = (law: string) => `SECTION 1. ${law} is hereby repealed.`
    const own = repeal("Section 54A of chapter 40 of the General Laws")
    expect(count(own, repeal("Section 54A of said chapter 40"))).toEqual([1, 1])
    expect(
      count(own, change("Chapter 40", "striking out section 54A."))
    ).toEqual([1, 1])
    expect(count(own, repeal("Section 54B of chapter 40"))).toEqual([0, 1])
    expect(
      count(own, repeal("Subsection (b) of section 54A of chapter 40"))
    ).toEqual([0, 1])
  })

  it("takes dates and amounts for blanks, and lists them", () => {
    const until = (day: string, sum: string) =>
      change(
        "Section 9 of chapter 12",
        `adding the following sentence:- Until ${day} the fee is ${sum}.`
      )
    const { found } = howMuch(
      until("July 1, 2027", "$5,000,000"),
      until("July 31, 2030", "5 million dollars")
    )
    expect(found).toHaveLength(1)
    expect(otherValues(found[0].piece, found[0].other)).toEqual([
      { mine: "July 1, 2027", theirs: "July 31, 2030" }
    ])
  })

  it("needs the same figure struck where there are only figures", () => {
    const figures = (out: string, into: string) =>
      change(
        "Section 9 of chapter 12",
        `striking out the figure “${out}” and inserting in place thereof the following figure:- ${into}.`
      )
    expect(count(figures("2027", "2030"), figures("2027", "2032"))).toEqual([
      1, 1
    ])
    expect(count(figures("90", "120"), figures("30", "60"))).toEqual([0, 1])
  })

  it("uses no section twice", () => {
    const fence = `SECTION 1. ${words(0, 60)}`
    expect(count(`${fence}\n${fence.replace("1.", "2.")}`, fence)).toEqual([
      1, 2
    ])
  })
})

describe("whether AI is asked about a match", () => {
  const asked = (small: string, big = small) =>
    howMuch(small, big).found.map(asksAi)

  it("isn't where both change a chapter of the law that exists", () => {
    const added = `inserting after section 3 the following section:- Section 3A. ${words(
      0,
      30
    )}`
    for (const how of [`striking out the words ${words(0, 9)}`, added])
      expect(asked(change("Chapter 9 of the General Laws", how))).toEqual([
        false
      ])
  })

  it("is where they write a new chapter, or name no law", () => {
    const chapter = (number: string) =>
      `SECTION 1. The General Laws are hereby amended by inserting after chapter 9 the following chapter:- Chapter ${number}. ${words(
        0,
        60
      )}`
    expect(asked(chapter("9A"), chapter("9B"))).toEqual([true])
    expect(asked(`SECTION 1. ${words(0, 60)}`)).toEqual([true])
  })
})
