import { besides, commonRuns } from "./common"
import { longestRun, runsOf, wordsOf } from "./compare"
import { inFinal, pairOf, readSections } from "./match"
import { billSections, paragraphsOf } from "./text"

const NONE = new Set<string>()
const words = (n: number, name = "word") =>
  Array.from({ length: n }, (_, i) => `${name}${i}`).join(" ")

/** A bill of one section that adds a paragraph to the law. */
const adding = (body: string, where = "Section 9 of chapter 40R") =>
  readSections(
    `SECTION 1. ${where} of the General Laws is hereby amended by adding the following paragraph:- ${body}`
  )[0]

describe("a bill's text", () => {
  it("is cut at its own sections and not at those of the law it writes", () => {
    const sections = billSections(
      "Be it enacted.\nSECTION 1. Chapter 7 is hereby amended by adding the following section:-\nSection 4U. Grants.\nSECTION 2A. This act shall take effect on July 1, 2027."
    )
    expect(sections.map(({ number }) => number)).toEqual(["1", "2A"])
    expect(sections[0].paragraphs.join(" ")).toContain("Section 4U. Grants.")
  })

  it("is read without the line numbers of a printed page", () => {
    const lines = Array.from({ length: 25 }, (_, i) => `${i + 1}line${i + 1}`)
    lines[0] = "1 A first line"
    expect(paragraphsOf(lines.join("\n"))[0]).toMatch(/^A first line line2/)
  })
})

describe("the longest run two texts share", () => {
  it("is unbroken in both of them", () => {
    // Both halves are in the other text, and not next to each other.
    const one = wordsOf(`${words(8, "a")} ${words(8, "b")}`).words
    const other = wordsOf(`${words(8, "b")} and ${words(8, "a")}`).words
    expect(longestRun(one, other)).toEqual([0, 8])
  })

  it("leaves out one made only of words every bill has", () => {
    const text = wordsOf(words(10)).words
    expect(longestRun(text, text, new Set(runsOf(text)))).toEqual([0, 0])
  })
})

describe("a match", () => {
  it("shares wording where a long run and much of a section are the same", () => {
    const body = words(60)
    const pair = pairOf(adding(body), adding(`${body} ${words(40, "x")}`), NONE)
    expect(pair).toMatchObject({ kind: "shares", law: "40R:9", shared: 60 })
    expect(pair!.passage).toBe(body)
  })

  it("is similar with less in common, in the same section of law", () => {
    const small = `${words(15)} ${words(100, "x")} ${words(12, "y")}`
    const big = `${words(15)} ${words(100, "z")} ${words(12, "y")}`
    expect(pairOf(adding(small), adding(big), NONE)?.kind).toBe("similar")
  })

  it("is none where only the subject is the same", () => {
    expect(
      pairOf(
        adding("The department shall train members of planning boards."),
        adding("Members of planning boards shall complete a free training."),
        NONE
      )
    ).toBeNull()
  })

  it("is none for a date, a list of sums, or bonds", () => {
    const text = (body: string) => readSections(`SECTION 1. ${body}`)[0]
    for (const body of [
      "Sections 42 and 45 to 47, inclusive, of this act shall take effect on July 1, 2027, except as this act or another law provides for it in these words here.",
      "To provide for a program of community development, the sums set forth in this section are hereby made available, subject to the laws on the disbursement of public funds.",
      "To meet the expenditures necessary, the state treasurer shall, upon receipt of a request by the governor, issue and sell bonds of the commonwealth in an amount to be specified by the governor."
    ])
      expect(pairOf(text(body), text(body), NONE)).toBeNull()
  })

  it("does not count the words many bills have, or today's law", () => {
    const body = words(60)
    const bills = Array.from({ length: 9 }, (_, i) => ({
      id: `H${i}`,
      title: `An Act relative to ${"abcdefghi"[i]}`,
      text: body
    }))
    const section = adding(body)
    const often = commonRuns(section.runs, bills, [])
    expect(pairOf(section, section, often)).toBeNull()
    expect(pairOf(section, section, commonRuns(section.runs, bills.slice(3), []))) // prettier-ignore
      .not.toBeNull()
    expect(pairOf(section, section, besides(NONE, [body]))).toBeNull()
  })
})

describe("a section in the final text", () => {
  const final = (text: string) => ({ bill: "H9", sections: readSections(text) })
  const fund = adding(words(60))
  const lead =
    "SECTION 3. Section 9 of chapter 40R of the General Laws is hereby amended by adding the following"

  it("is there word for word, alone or with more", () => {
    expect(
      inFinal(
        fund,
        final(`${lead} 2 paragraphs:- ${words(60)} ${words(9, "x")}`),
        NONE
      )
    ).toEqual({ bill: "H9", section: "3", result: "same" })
  })

  it("is there with changes", () => {
    expect(
      inFinal(
        fund,
        final(`${lead} paragraph:- ${words(55)} ${words(9, "x")}`),
        NONE
      )
    ).toEqual({ bill: "H9", section: "3", result: "changed" })
  })

  it("is left out", () => {
    expect(
      inFinal(fund, final(`${lead} paragraph:- ${words(60, "x")}`), NONE)
    ).toEqual({ bill: "H9", section: null, result: "leftOut" })
  })
})
