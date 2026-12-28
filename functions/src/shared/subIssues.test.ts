import { OTHER_PART, SortedBill, sortedBills } from "./sortedBills"
import {
  goesBySubIssues,
  partOf,
  placeBills,
  placeUnder,
  SUB_ISSUES,
  subIssueFrom,
  subIssueOf,
  subIssuesOf,
  titleKey
} from "./subIssues"

describe("the standing list", () => {
  it("gives every sub-issue its own number, and every hearing one place", () => {
    const ids = SUB_ISSUES.map(s => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    const from = SUB_ISSUES.flatMap(s => s.from)
    expect(new Set(from).size).toBe(from.length)
  })

  it("names no two alike under one issue", () => {
    const names = SUB_ISSUES.map(s => `${s.issue}: ${s.name.toLowerCase()}`)
    expect(new Set(names).size).toBe(names.length)
  })

  it("finds a sub-issue by any hearing it was drawn from", () => {
    expect(subIssueFrom(5187)?.id).toBe(5187)
    expect(subIssueFrom(5436)).toBe(subIssueFrom(5187))
    expect(subIssueFrom(1)).toBeUndefined()
  })

  it("does not take a hearing for the sorted sub-issue of its number", () => {
    expect(subIssueOf(5474)?.issue).toBe("housing")
    expect(subIssueFrom(5474)).toBeUndefined()
  })

  it("lists no sub-issue for the bills that fit none", () => {
    expect(subIssueOf(OTHER_PART)).toBeUndefined()
  })
})

describe("which issues go by sub-issues", () => {
  it("is each one whose bills are sorted, and all from the 195th session", () => {
    expect(goesBySubIssues(194, "housing")).toBe(true)
    expect(goesBySubIssues(194, "taxes")).toBe(false)
    expect(goesBySubIssues(193, "housing")).toBe(false)
    expect(goesBySubIssues(195, "housing")).toBe(true)
    expect(goesBySubIssues(195, "taxes")).toBe(true)
  })
})

describe("titleKey", () => {
  it("reads a title past its stock words and its verb's form", () => {
    expect(titleKey("An Act to prevent roof leaks.")).toBe(
      titleKey("An Act preventing roof leaks")
    )
    expect(titleKey("An Act relative to roof leaks")).toBe("roof leaks")
    expect(titleKey("Resolve relative to roof leaks")).toBe("roof leaks")
  })

  it("does not tell bills apart by one word", () => {
    expect(titleKey("An Act relative to transportation")).toBe("")
  })
})

describe("placeBills", () => {
  const last = [
    { id: "H10", title: "An Act to prevent roof leaks", part: 1 },
    { id: "H11", title: "An Act relative to clean ponds", part: 3 },
    { id: "H12", title: "An Act preventing roof leaks", part: 3 },
    { id: "H13", title: "An Act relative to ponds", part: 3 }
  ]
  const place = (title: string, sorted: SortedBill[] = []) =>
    placeBills([{ id: "H1", title }], { sorted, last }).get("H1")

  it("puts a bill filed again where its title was, the first that fits", () => {
    expect(place("An Act preventing roof leaks")).toBe(1)
    expect(place("An Act relative to clean ponds")).toBe(3)
  })

  it("leaves out a new title, and one too short to go by", () => {
    expect(place("An Act relative to skylights and attics")).toBeUndefined()
    expect(place("An Act relative to ponds")).toBeUndefined()
  })

  it("takes a hand's placing over the title's, Other among them", () => {
    const by = (part: number) => [{ id: "H1", title: "", part }]
    expect(place("An Act preventing roof leaks", by(3))).toBe(3)
    expect(place("An Act preventing roof leaks", by(OTHER_PART))).toBe(
      OTHER_PART
    )
  })
})

describe("placeUnder", () => {
  const none = async () => {
    throw Error("should not ask for hearings")
  }

  it("goes by the sorted bills, and never puts the rest under Other", async () => {
    const placed = await placeUnder(
      194,
      "housing",
      [
        { id: "H1573", title: "" },
        { id: "H9999", title: "An Act relative to something nobody read" }
      ],
      none
    )
    expect(placed).toEqual(new Map([["H1573", OTHER_PART]]))
  })

  it("finds a new session's bill among last session's sorted ones", async () => {
    const [bill] = await sortedBills(194, "housing")
    const placed = await placeUnder(
      195,
      "housing",
      [{ id: "S1", title: bill.title }],
      none
    )
    expect(placed.get("S1")).toBe(bill.part)
  })

  it("goes by last session's hearings for an issue not sorted yet", async () => {
    const insurance = subIssuesOf("insurance")[0]
    const placed = await placeUnder(
      195,
      "insurance",
      [{ id: "H1", title: "An Act insuring old roofs" }],
      async hearings =>
        new Map(
          hearings
            .filter(id => id === insurance.from[0])
            .map(id => [
              id,
              [{ id: "H9", title: "An Act to insure old roofs" }]
            ])
        )
    )
    expect(placed.get("H1")).toBe(insurance.id)
  })
})

describe("partOf", () => {
  it("tells a sorted bill's part by any of its numbers", async () => {
    const bills = [
      { id: "H9999", title: "" },
      { id: "H1573", title: "" }
    ]
    expect(await partOf(194, "housing", bills)).toBe(OTHER_PART)
    expect(await partOf(194, "housing", bills.slice(0, 1))).toBeNull()
  })

  it("has none to tell in an issue that is not sorted", async () => {
    expect(await partOf(194, "taxes", [])).toBeUndefined()
    expect(await partOf(195, "taxes", [])).toBeUndefined()
  })
})
