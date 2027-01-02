import {
  readyAmendment,
  sameEdit,
  changed,
  setBeside,
  trace,
  Traced,
  unitsOf,
  wordingIn
} from "./debate"

/** Sections of a bill, written as its text has them. */
const sections = (texts: Record<string, string>) =>
  Object.entries(texts).map(([number, text]) => ({
    number,
    paragraphs: text.split("\n")
  }))

const FUND =
  "Chapter 23J of the General Laws is hereby amended by adding the following section:-\nSection 17. There shall be a fund for offshore wind, administered by the center without further appropriation, to speed the start of projects and lower their risk for ratepayers in every city and town of the commonwealth."
const PARKING =
  "Section 3 of chapter 40A of the General Laws, as appearing in the 2024 Official Edition, is hereby amended by striking out, in line 12, the words “two parking spaces” and inserting in place thereof the following words:- one parking space."
const TREES =
  "Said chapter 40A is hereby further amended by inserting after section 9 the following section:-\nSection 9F. A city or town may require that no fewer than 4 trees be planted for each new building of more than 10 units, and may set the species and size of each tree."

const draftOf = (texts: Record<string, string>, ids: Map<string, number>) =>
  unitsOf(sections(texts), ids)

function traced(
  draft: Record<string, string>,
  passed: Record<string, string>,
  amendments: Record<string, string>
) {
  const ids = new Map<string, number>()
  const before = draftOf(draft, ids)
  const ready = Object.entries(amendments).map(([number, text]) =>
    readyAmendment({ number, text }, before, ids)
  )
  return {
    ids,
    ready,
    before,
    sections: trace(before, draftOf(passed, ids), ready, ids)
  }
}
const short = ({ section, how, by }: Traced) => [section.label, how, by]

describe("which amendment added a section", () => {
  it("is none where the draft has the section, whatever its number", () => {
    const { sections } = traced(
      { "4": PARKING, "5": TREES },
      { "7": PARKING, "8": TREES },
      {}
    )
    expect(sections.map(short)).toEqual([
      ["7", "draft", []],
      ["8", "draft", []]
    ])
  })

  it("is the one whose own section is at least 80% the same", () => {
    const { sections } = traced(
      { "4": PARKING },
      { "4": PARKING, "5": FUND },
      {
        "12": `Ms. Poe moves to amend the bill by inserting after section 4 the following section:-\nSECTION 4A. ${FUND.replace(
          "every city and town",
          "each city and town"
        )}`,
        "13": `Ms. Poe moves to amend the bill by inserting after section 4 the following section:-\nSECTION 4B. ${TREES}`
      }
    )
    expect(sections.map(short)).toEqual([
      ["4", "draft", []],
      ["5", "new", ["12"]]
    ])
  })

  it("reads “said chapter” by the section that it goes after", () => {
    const { sections } = traced(
      { "4": PARKING },
      { "4": PARKING, "5": TREES },
      {
        "12": `Ms. Poe moves to amend the bill by inserting after section 4 the following section:-\nSECTION 4A. ${TREES}`
      }
    )
    expect(short(sections[1])).toEqual(["5", "new", ["12"]])
  })

  it("is none below 80%, and says which came closest from 50%", () => {
    const half = `${FUND.slice(
      0,
      FUND.indexOf("speed")
    )}pay for the training of 200 electricians, welders and divers at colleges near the coast.`
    const { sections } = traced(
      { "4": PARKING },
      { "4": PARKING, "5": FUND },
      {
        "12": `Ms. Poe moves to amend the bill by inserting after section 4 the following section:-\nSECTION 4A. ${half}`
      }
    )
    expect(sections[1]).toMatchObject({
      how: "new",
      by: [],
      closest: { number: "12" }
    })
    expect(sections[1].closest!.score).toBeLessThan(0.8)
  })

  it("compares the words that changed, where it edits a section", () => {
    const { sections } = traced(
      { "4": PARKING, "5": TREES },
      { "4": PARKING, "5": TREES.replace("10 units", "25 units") },
      {
        "30": "Mr. Roe moves that the proposed new text be amended in section 5, by striking out the words “10 units” and inserting in place thereof the following words:- 25 units.",
        "31": "Mr. Roe moves that the proposed new text be amended in section 5, by striking out the words “4 trees” and inserting in place thereof the following words:- 6 trees."
      }
    )
    expect(sections.map(short)).toEqual([
      ["4", "draft", []],
      ["5", "changed", ["30"]]
    ])
  })

  it("tells the clerk's corrections from a change", () => {
    const long = `${TREES} ${FUND.split(":-\n")[1]}`
    const ids = new Map<string, number>()
    const draft = draftOf({ "4": long }, ids)
    const how = (text: string) =>
      setBeside(draft, draftOf({ "4": text }, ids))[0].how
    expect(how(long)).toBe("draft")
    expect(how(long.replace("speed the start", "speed up the start"))).toBe(
      "corrected"
    )
    expect(how(long.replace("4 trees", "5 trees"))).toBe("changed")
  })

  it("is several, where a section has more than one of the law's own", () => {
    const two =
      "The General Laws are hereby amended by inserting after chapter 112A the following 2 chapters:-\nCHAPTER 112B. NURSES\nSection 1. A nurse licensed in another state of the compact may practice here under that license, as long as it is in good standing.\nCHAPTER 112C. TEACHERS\nSection 1. A teacher with a license from a member state shall be given one here within 60 days of asking, without another test."
    const [, nurses, teachers] = two.split(/\n(?=CHAPTER)/)
    const law = (chapter: string) =>
      `Ms. Poe moves to amend the bill by inserting after section 4 the following section:-\nSECTION 4A. The General Laws are hereby amended by inserting after chapter 112A the following chapter:-\n${chapter}`
    const { sections } = traced(
      { "4": PARKING },
      { "4": PARKING, "5": two },
      { "11": law(nurses), "12": law(teachers) }
    )
    expect(short(sections[1])).toEqual(["5", "new", ["11", "12"]])
    expect(sections[1].parts).toEqual({
      "112B": { how: "new", by: ["11"] },
      "112C": { how: "new", by: ["12"] }
    })
  })

  it("is never taken from a section that only gives dates", () => {
    const { sections } = traced(
      { "4": PARKING },
      {
        "4": PARKING,
        "5": "Section 4 shall take effect on July 1, 2027."
      },
      {
        "12": "Ms. Poe moves to amend the bill by adding the following section:-\nSECTION 90. Section 4A shall take effect on January 1, 2028."
      }
    )
    expect(short(sections[1])).toEqual(["5", "new", []])
  })
})

describe("a line of the budget", () => {
  const until = (item: string, after: string, year = 2027) =>
    `Item ${item} of section 2 of chapter 9 of the acts of 2025 is hereby amended by inserting after the word “${after}” the following words:- and such funds shall be made available until June 30, ${year}.`
  const moved = (text: string) =>
    `Mr. Roe of Poe moves to amend the bill by adding the following section:- SECTION X. ${text}`

  it("is told from others by its number and by where the words go", () => {
    const { sections } = traced(
      { "4": PARKING },
      { "4": PARKING, "5": until("1599-0026", "regulations") },
      {
        "1": moved(until("1599-0026", "playground")),
        "2": moved(until("7008-1116", "regulations")),
        "3": moved(until("1599-0026", "town regulations"))
      }
    )
    expect(short(sections[1])).toEqual(["5", "new", ["3"]])
  })

  it("is found with single quotation marks too", () => {
    const { sections } = traced(
      { "4": PARKING },
      { "4": PARKING, "5": until("7008-0900", "events") },
      {
        "2": moved(
          until("7008-0900", "events").replace(/“/g, "‘").replace(/”/g, "’")
        )
      }
    )
    expect(short(sections[1])).toEqual(["5", "new", ["2"]])
  })
})

describe("an edit", () => {
  it("is the same where the same words went in and out", () => {
    const made = changed(
      "no fewer than 4 trees shall be planted",
      "no fewer than 6 trees shall be planted each year"
    )
    const asked = (words: string, struck: string) => ({
      section: "4",
      bag: changed(struck, words),
      byName: false,
      adds: words,
      item: null
    })
    expect(sameEdit(made, asked("6 trees each year", "4 trees"))).toBe(1)
    expect(sameEdit(made, asked("an oak", "4 trees"))).toBeLessThan(0.5)
  })
})

describe("whether a member's wording is in the bill", () => {
  const draft = {
    "2": "For roads in the city of Salem, $10,000.",
    "4": PARKING
  }
  const passed = {
    "2": "For roads in the city of Salem, $10,000; provided further, that not less than $50,000 shall be expended to the town of Athol for the repair of the roof of its public library.",
    "4": PARKING,
    "5": FUND
  }
  const consolidated = {
    A: `Mr. Chair moves to amend the bill in section 2 by adding the following words:- “; provided further, that not less than $50,000 shall be expended to the town of Athol for the repair of the roof of its public library”. And further amend the bill by inserting after section 4 the following section:-\nSECTION 4A. ${FUND}`
  }
  const share = (text: string) => {
    const { ids, ready, before, sections } = traced(draft, passed, consolidated)
    return wordingIn(
      readyAmendment({ number: "9", text }, before, ids),
      sections,
      ready,
      ids
    )
  }

  it("is, for a section and for an earmark of any amount", () => {
    expect(
      share(
        `Ms. Poe moves to amend the bill by adding the following section:-\nSECTION X. ${FUND}`
      )
    ).toBe(1)
    expect(
      share(
        "Ms. Poe moves to amend the bill in section 2 by adding the following words:- “; provided further, that not less than $200,000 shall be expended to the town of Athol for the repair of the roof of its public library”"
      )
    ).toBe(1)
  })

  it("isn't, or only in part", () => {
    expect(
      share(
        "Ms. Poe moves to amend the bill in section 2 by adding the following words:- “; provided further, that not less than $200,000 shall be expended to the town of Orange for new swings at its largest playground”"
      )
    ).toBe(0)
    const half = share(
      `Ms. Poe moves to amend the bill by adding the following 2 sections:-\nSECTION X. ${FUND}\nSECTION Y. ${TREES.replace(
        "Said chapter 40A",
        "Chapter 40A of the General Laws"
      )}`
    )
    expect(half).toBeGreaterThan(0.2)
    expect(half).toBeLessThan(0.8)
  })

  it("isn't known where it asks for nothing that can be looked for", () => {
    expect(
      share("Ms. Poe moves to amend the bill by striking out section 116")
    ).toBeNull()
  })
})
