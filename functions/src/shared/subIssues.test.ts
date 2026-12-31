import { OTHER_PART, titleKey } from "./sortedBills"
import { readLists } from "./sortedBills/lists"
import {
  coversOf,
  goesBySubIssues,
  homesOf,
  kindOfBill,
  ISSUE_COMMITTEES,
  OWN_NUMBERS,
  placesOfAll,
  placesOfBill,
  placeUnder,
  SUB_ISSUES,
  subIssueOf,
  subIssuesOf,
  subIssueToFollow
} from "./subIssues"

describe("the standing list", () => {
  it("gives every sub-issue its own number", () => {
    const ids = SUB_ISSUES.map(s => s.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("has parts for every issue, each named and described", async () => {
    for (const issue of Object.keys(ISSUE_COMMITTEES))
      expect(subIssuesOf(issue).length).toBeGreaterThan(1)
    expect(SUB_ISSUES.filter(s => !s.name)).toEqual([])
    const covers = await coversOf()
    expect(Object.keys(covers).map(Number).sort()).toEqual(
      SUB_ISSUES.map(s => s.id).sort()
    )
    expect(Object.values(covers).filter(text => !text)).toEqual([])
  })

  it("names no two alike under one issue", () => {
    const names = SUB_ISSUES.map(s => `${s.issue}: ${s.name.toLowerCase()}`)
    expect(new Set(names).size).toBe(names.length)
  })

  it("numbers a sub-issue as a hearing or past any hearing's number", () => {
    // The hearings' numbers had reached about 5,800 by the end of 2026.
    expect(
      SUB_ISSUES.filter(({ id }) => id > 5_800 && id < OWN_NUMBERS)
    ).toEqual([])
  })

  it("lists no sub-issue for the bills that fit none", () => {
    expect(subIssueOf(OTHER_PART)).toBeUndefined()
  })

  it("offers no following of bills that share a kind and no subject", () => {
    const apart = SUB_ISSUES.filter(s => s.apart)
    expect(apart.map(s => s.issue)).toEqual(["public-employees"])
    for (const { id } of apart) {
      expect(subIssueOf(id)).toBeDefined()
      expect(subIssueToFollow(id)).toBeUndefined()
    }
    expect(subIssueToFollow(5367)?.id).toBe(5367)
  })
})

describe("which sessions go by sub-issues", () => {
  it("is each from the first whose bills were sorted", () => {
    expect(goesBySubIssues(193)).toBe(false)
    expect(goesBySubIssues(194)).toBe(true)
    expect(goesBySubIssues(195)).toBe(true)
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

describe("where a bill is", () => {
  it("is found by number, whichever committee has it", async () => {
    // A bill the revenue committee heard, and one the housing committee did.
    expect(await homesOf(194, { id: "H3166", title: "" })).toEqual(["housing"])
    expect(await homesOf(194, { id: "S2701", title: "" })).toEqual([
      "older-adults"
    ])
    expect(await homesOf(194, { id: "H99999", title: "An Act" })).toEqual([])
  })

  it("is found by last session's title in the next", async () => {
    const { title, place } = readLists(194).find(b => b.id === "H3166")!
    expect(await placesOfBill(195, { id: "H1", title })).toEqual([place])
    // Numbers begin again each session.
    expect(await homesOf(195, { id: "H3166", title: "Another act" })).toEqual(
      []
    )
    // One word tells nothing, and neither does a budget's title.
    for (const title of ["An Act relative to transportation", titleOf("H1")])
      expect(await placesOfBill(195, { id: "H1", title })).toEqual([])
  })

  it("is every place of a proposal's bills, each once", async () => {
    const bills = ["H99999", "H3166", "S2701", "H3166"].map(id => ({
      id,
      title: ""
    }))
    const places = await placesOfAll(194, bills)
    expect(places.map(({ issue }) => issue)).toEqual([
      "housing",
      "older-adults"
    ])
    expect(await placesOfAll(194, bills.slice(0, 1))).toEqual([])
  })

  it("is no part for a bill that covers many subjects", async () => {
    expect(await kindOfBill(194, { id: "H1" })).toBe("many")
    expect(await placesOfBill(194, { id: "H1", title: "" })).toEqual([])
    expect(await kindOfBill(194, { id: "H3166" })).toBeNull()
    // A sick leave bank.
    expect(await kindOfBill(194, { id: "H4102" })).toBe("one-person")
  })
})

const titleOf = (id: string) => readLists(194).find(b => b.id === id)!.title

describe("placeUnder", () => {
  it("leaves out bills not sorted, and those of another issue", async () => {
    const placed = await placeUnder(194, "housing", [
      { id: "S993", title: "" },
      { id: "S2701", title: "" },
      { id: "H99999", title: "An Act relative to something nobody read" }
    ])
    expect(placed).toEqual(new Map([["S993", [5367]]]))
  })
})
