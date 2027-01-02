import { readFacts, writeFacts } from "./facts"
import {
  conferenceOf,
  decisions,
  GOVERNORS,
  HistoryLine,
  otherPrintings,
  replacedBy,
  textFor,
  wholeTextDecision
} from "./history"
import { listName, listsShown } from "./index"
import { isWholeText, listedIn, partsOf, readPage } from "./text"

const line = (
  Action: string,
  Branch = "House",
  Date: string | null = "2026-07-23T00:00:00"
): HistoryLine => ({ Date, Branch, Action })

describe("what the history says of amendments", () => {
  it("reads one vote on one amendment", () => {
    const found = decisions([
      line("Amendment #55 (Keenan) adopted", "Senate"),
      line(
        "Amendment 160 rejected - 30 YEAS to 122 NAYS (See YEA and NAY No. 271)"
      ),
      line(
        "Consolidated amendment A adopted - 132 YEAS to 19 NAYS (See YEA and NAY No. 273)"
      )
    ])
    expect(found.get("55")).toEqual({ outcome: "adopted", date: "2026-07-23" })
    expect(found.get("160")).toEqual({
      outcome: "rejected",
      date: "2026-07-23",
      vote: [30, 122]
    })
    expect(found.get("A")?.vote).toEqual([132, 19])
  })

  it("reads amendments that were voted on together, and how many", () => {
    const found = decisions([
      line(
        "The following amendments were considered as one and rejected:3, 6, 7, 428.1"
      )
    ])
    expect(Array.from(found.keys())).toEqual(["3", "6", "7", "428.1"])
    expect(found.get("7")).toEqual({
      outcome: "rejected",
      date: "2026-07-23",
      together: 4
    })
  })

  it("reads a whole new text by the number it is printed under", () => {
    const recommended = line(
      "Committee recommended ought to pass with an amendment, substituting therefor a bill with the same title, see H5610"
    )
    expect(wholeTextDecision("H5610", [recommended])?.outcome).toBe("pending")
    for (const says of [
      "New draft substituted, see H5610",
      "Amended by substitution of a bill with the same title, see H5610",
      "Amended by striking out all after the enacting clause and inserting in place thereof the text of H5610"
    ])
      expect(
        wholeTextDecision("H5610", [recommended, line(says)])?.outcome
      ).toBe("adopted")
    expect(wholeTextDecision("H561", [recommended])).toBeNull()
  })

  it("reads the Governor's amendment, which has no number", () => {
    expect(
      decisions([line("Governor's amendment adopted, in concurrence")]).get(
        GOVERNORS
      )?.outcome
    ).toBe("adopted")
  })

  it("doesn't read an outcome in a name, and takes the last word", () => {
    const found = decisions([
      line("Amendment 12 (Adopted Children) pending"),
      line("Amendment 13 rejected"),
      line("Amendment 13 adopted", "House", null)
    ])
    expect(found.has("12")).toBe(false)
    expect(found.get("13")).toEqual({ outcome: "adopted", date: null })
  })
})

describe("the numbers of one bill", () => {
  const histories = new Map<string, HistoryLine[]>([
    [
      "S3178",
      [
        line("Reprinted, as amended, see S3228", "Senate"),
        line("Substituted, as amended for H5576", "Senate")
      ]
    ],
    ["S3228", [line("Text of S3178, reprinted as amended", "Senate")]],
    ["H5562", []],
    [
      "H5576",
      [
        line("H5562, published as amended"),
        line(
          "Amended by striking out all after the enacting clause and inserting in place thereof the text of S3178",
          "Senate"
        ),
        line("Reprinted, as amended, see S3228", "Senate")
      ]
    ],
    ["H5510", [line("Text of an amendment, see S3064")]],
    ["H5518", [line("H5510, published as amended")]],
    ["S3064", []],
    [
      "H9999",
      [
        line("Reported from the committee of conference"),
        line("Reported on a part of H5576")
      ]
    ],
    ["H1", [line("New draft substituted, see H2")]],
    ["H2", []]
  ])
  const shown = listsShown(histories, [
    { bill: "S3178", branch: "Senate" },
    { bill: "H5562", branch: "House" },
    { bill: "S3064", branch: "House" },
    { bill: "H1", branch: "House" }
  ])
  const names = (bill: string) => {
    const has = shown.get(bill)
    return (
      has && { lists: has.lists.map(listName), links: has.links.map(listName) }
    )
  }

  it("reads only numbers of the same chamber", () => {
    expect(otherPrintings("H5576", histories.get("H5576")!)).toEqual({
      became: [],
      was: ["H5562"]
    })
    expect(replacedBy(histories.get("H5576")!)).toEqual(["S3178"])
    expect(textFor(histories.get("H5510")!)).toBe("S3064")
    expect(conferenceOf(histories.get("H9999")!)).toBe("H5576")
    expect(conferenceOf(histories.get("S3178")!)).toBeNull()
  })

  it("shows one list on each number, and links to the other chamber's", () => {
    expect(names("S3228")).toEqual({ lists: ["S3178 Senate"], links: [] })
    expect(names("H5576")).toEqual({
      lists: ["H5562 House"],
      links: ["S3178 Senate"]
    })
  })

  it("links a conference committee's bill to both lists", () => {
    expect(names("H9999")).toEqual({
      lists: [],
      links: ["H5562 House", "S3178 Senate"]
    })
  })

  it("shows the House's amendments on its own text for a Senate bill", () => {
    expect(names("H5518")).toEqual({ lists: ["S3064 House"], links: [] })
  })

  it("doesn't link numbers that the record doesn't", () => {
    expect(names("H2")).toBeUndefined()
  })
})

describe("the facts as they are kept", () => {
  it("come back as they were", () => {
    const one = {
      number: "428.1",
      title: "Juvenile Jurisdiction",
      sponsor: "Brendan P. Crighton",
      outcome: "adopted" as const,
      date: "2026-07-23",
      together: null,
      vote: [30, 9] as const,
      redraft: 2,
      under: ["A", "B"],
      printed: "S3221",
      whole: true,
      inBill: "none" as const
    }
    expect(readFacts(writeFacts(one))).toEqual(one)
    const bare = {
      ...one,
      outcome: null,
      date: null,
      vote: null,
      together: 121,
      redraft: null,
      under: [],
      printed: null,
      whole: false,
      inBill: null
    }
    expect(readFacts(writeFacts(bare))).toEqual(bare)
  })
})

describe("an amendment's text", () => {
  it("is read from the website's page", () => {
    const page = readPage(
      `<html><head><title>Withdrawn Amendment 300</title></head><body><p>Amendment ID: S3178-300-R1</p><p>Amendment 300</p><p>Healthy &amp; Safe Youth</p><p>Ms. Rausch moves that the proposed new text be amended by inserting the following section:-</p><p>&ldquo;SECTION X. Chapter 71&nbsp;of the General Laws</p><p>Additional co-sponsor(s) added to Amendment 300</p><p>Mr. Eldridge</p></body></html>`
    )
    expect(page).toEqual({
      title: "Healthy & Safe Youth",
      redraft: 1,
      withdrawn: true,
      paragraphs: [
        "Ms. Rausch moves that the proposed new text be amended by inserting the following section:-",
        "“SECTION X. Chapter 71 of the General Laws"
      ]
    })
    expect(readPage("<title>Error</title>")).toBeNull()
  })

  it("is taken apart: the sections it writes, without the instruction", () => {
    const [part, ...rest] = partsOf(
      [
        "Ms. Creem moves that the bill be amended by adding the following sections:-",
        "SECTION XX. Chapter 149 of the General Laws is hereby amended by inserting after section 52E the following section:-",
        "Section 52F. An employer shall not do so.",
        "SECTION XX. This act shall take effect in 90 days."
      ].join("\n")
    )
    expect(rest).toEqual([])
    expect(part.says).toMatch(/^Ms\. Creem moves/)
    expect(part.sections.map(({ label }) => label)).toEqual(["XX", "XX"])
    expect(part.sections[0].text).toMatch(/^Chapter 149/)
    expect(part.sections[0].text).toMatch(/do so\.$/)
  })

  it("is taken apart: an edit of a section, and what is moved further", () => {
    const parts = partsOf(
      [
        "Mr. Tarr moves that the proposed new text be amended in section 2A, in item 7002-8071, by striking out the figure “$500” and inserting in place thereof the following figure:- $900;",
        "and moves to further amend the bill by inserting after section 133 the following section:-",
        "SECTION 133A. Chapter 84 is hereby amended by striking out section 18."
      ].join("\n")
    )
    expect(parts).toHaveLength(2)
    expect(parts[0].edits?.section).toBe("2A")
    expect(parts[1].sections.map(({ label }) => label)).toEqual(["133A"])
  })

  it("is a whole new text where it begins with its own first section", () => {
    expect(
      isWholeText(
        "SECTION 1. Chapter 6 of the General Laws is hereby amended by striking out section 2."
      )
    ).toBe(true)
    expect(
      isWholeText(
        "Mr. Tarr moves to amend the bill by inserting the following section:-\nSECTION 1. Chapter 6 is hereby amended."
      )
    ).toBe(false)
  })

  it("names the amendments that a consolidated one lists", () => {
    expect(
      listedIn("Consolidated A\nAmendments: 25, 71, 103\nBy adding")
    ).toEqual(["25", "71", "103"])
    expect(listedIn("Mr. Tarr moves")).toEqual([])
  })
})
