import { changesOf } from "./changes"
import { billSections, paragraphsOf } from "./text"

const read = (...sections: string[]) =>
  changesOf(
    billSections(
      sections.map((one, i) => `SECTION ${i + 1}. ${one}`).join("\n")
    )
  )
const law = (...sections: string[]) =>
  read(...sections).map(
    change =>
      change &&
      [
        change.law.of,
        change.law.chapter,
        change.law.isNew ? "new" : change.law.sections.join()
      ].join(" ")
  )

describe("the law a section changes", () => {
  it("is the one its first words name", () => {
    expect(
      law(
        "Section 3A of chapter 23A of the General Laws, as appearing in the 2024 Official Edition, is hereby amended by striking out the word “a”.",
        "Subsection (b) of section 16 of chapter 76 of the acts of 2021, as amended by section 4 of chapter 98 of the acts of 2022, is hereby amended by striking out the word “a”.",
        "Chapter 40R of the General Laws is hereby amended in section 9 by striking out the word “a”.",
        "Notwithstanding section 5 of chapter 40 of the General Laws, every pond shall have a fence."
      )
    ).toEqual(["GL 23A 3A", "Acts 2021 76 16", "GL 40R 9", null])
  })

  it("follows “said section” and “said chapter” back", () => {
    const said = "is hereby further amended by striking out the word “b”."
    expect(
      law(
        "Section 2 of chapter 9 of the acts of 2025 is hereby amended by striking out the word “a”.",
        `Item 1599-0001 of said section 2 of said chapter 9, as so amended, ${said}`,
        `Said section 2 ${said}`,
        `Section 7 of said chapter 9 ${said}`,
        `Said chapter 9 ${said}`,
        `Section 2 of chapter 9 ${said}`
      )
    ).toEqual([
      "Acts 2025 9 2",
      "Acts 2025 9 2",
      "Acts 2025 9 2",
      "Acts 2025 9 7",
      "Acts 2025 9 ",
      "GL 9 2"
    ])
  })

  it("has no number for a new section or chapter", () => {
    expect(
      law(
        "Chapter 9 of the General Laws is hereby amended by inserting after section 2 the following section:- Section 2A. Ponds.",
        "The General Laws are hereby amended by inserting after chapter 93L the following chapter:- CHAPTER 93M.",
        "Chapter 9 of the General Laws is hereby amended by striking out section 2 and inserting in place thereof the following section:- Section 2. Ponds."
      )
    ).toEqual(["GL 9 new", "GL  new", "GL 9 2"])
  })
})

it("keeps the words a section strikes and adds, and none of the rest", () => {
  const words = (how: string) =>
    read(`Section 1 of chapter 2 is hereby amended by ${how}`)[0]?.words
  expect(
    words(
      "striking out, in line 3, the words “two ponds” and inserting in place thereof the following words:- 3 ponds."
    )
  ).toBe("two ponds 3 ponds.")
  expect(
    words(
      "inserting after the word “pond”, in line 4, the following words:- or lake."
    )
  ).toBe("or lake.")
  expect(
    words(
      "striking out the definition of “Pond” and inserting in place thereof the following definition:- “Pond”, any standing water."
    )
  ).toBe("“Pond”, any standing water.")
  expect(
    words(
      "(1) striking out the word “a”; and (2) adding the following sentence:- No fee."
    )
  ).toBe("a No fee.")
  expect(read("Section 1 of chapter 2 is hereby repealed.")[0]?.words).toBe("")
})

describe("a printed page's text", () => {
  it("loses its line numbers and its head, and keeps its own numbers", () => {
    expect(
      paragraphsOf(
        "Be it enacted\n1 SECTION 1. Section 5 is hereby\n2amended by adding\n3the following:\n4 SECTION 2. Ponds."
      )
    ).toEqual([
      "SECTION 1. Section 5 is hereby amended by adding the following:",
      "SECTION 2. Ponds."
    ])
    // A few lines in a row that a bill numbers itself.
    expect(paragraphsOf("1. One pond\n2. Two ponds")).toEqual([
      "1. One pond",
      "2. Two ponds"
    ])
    expect(paragraphsOf("1st pond\n2nd pond\n3rd pond")).toHaveLength(3)
  })
})
