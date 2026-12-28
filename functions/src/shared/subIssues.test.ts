import {
  placeBills,
  SUB_ISSUES,
  SubIssue,
  subIssueOf,
  titleKey,
  usesSubIssues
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
    expect(subIssueOf(5187)?.id).toBe(5187)
    expect(subIssueOf(5436)).toBe(subIssueOf(5187))
    expect(subIssueOf(1)).toBeUndefined()
  })

  it("begins with the 195th session", () => {
    expect(usesSubIssues(194)).toBe(false)
    expect(usesSubIssues(195)).toBe(true)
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
  const roofs: SubIssue = {
    id: 1,
    issue: "housing",
    name: "Roofs",
    from: [1, 2]
  }
  const ponds: SubIssue = { id: 3, issue: "housing", name: "Ponds", from: [3] }
  const heard = new Map([
    [2, [{ id: "H10", title: "An Act to prevent roof leaks" }]],
    [
      3,
      [
        { id: "H11", title: "An Act relative to clean ponds" },
        { id: "H12", title: "An Act preventing roof leaks" },
        { id: "H13", title: "An Act relative to ponds" }
      ]
    ]
  ])
  const place = (title: string, byHand = {}) =>
    placeBills(195, [{ id: "H1", title }], heard, [roofs, ponds], byHand).get(
      "H1"
    )

  it("puts a bill filed again where its title was heard, the first that fits", () => {
    expect(place("An Act preventing roof leaks")).toBe(1)
    expect(place("An Act relative to clean ponds")).toBe(3)
  })

  it("leaves out a new title, and one too short to go by", () => {
    expect(place("An Act relative to skylights and attics")).toBeUndefined()
    expect(place("An Act relative to ponds")).toBeUndefined()
  })

  it("takes a hand's placing over the title's, unless it is elsewhere's", () => {
    expect(place("An Act preventing roof leaks", { H1: 3 })).toBe(3)
    expect(place("An Act preventing roof leaks", { H1: 99 })).toBe(1)
  })
})
