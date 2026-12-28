import { progressRank, readAction } from "./outcome"

describe("readAction", () => {
  it.each([
    [
      "Bill reported favorably by committee and referred to the committee on Senate Ways and Means",
      "advanced"
    ],
    [
      "Committee recommended ought to pass and referred to the committee on House Ways and Means",
      "advanced"
    ],
    ["Accompanied a study order, see S2931", "study"],
    ["Committee recommended ought NOT to pass", "adverse"],
    ["Bill reported adversely by committee", "adverse"],
    ["Reporting date extended to Friday, July 31, 2026", "pending"],
    [
      "Hearing scheduled for 05/12/2025 from 01:00 PM-05:00 PM in Gardner Auditorium",
      "pending"
    ],
    ["Hearing rescheduled to 06/02/2025", "pending"],
    ["Referred to the committee on Health Care Financing", "pending"],
    ["House concurred", "pending"]
  ])("reads %j as %s", (action, outcome) => {
    expect(readAction(action)).toEqual({ outcome, continuedIn: null })
  })

  it.each([
    ["Accompanied S857", "S857"],
    ["Accompanied a new draft, see H5385", "H5385"],
    ["New draft substituted, see S3116", "S3116"]
  ])("reads %j as continued in %s", (action, continuedIn) => {
    expect(readAction(action)).toEqual({ outcome: "continued", continuedIn })
  })

  it("names no bill for a continued bill whose action names none", () => {
    expect(readAction("Accompanied a new draft")).toEqual({
      outcome: "continued",
      continuedIn: null
    })
  })

  it("leaves a wording it doesn't know unread", () => {
    for (const action of ["Read second", "Passed to be engrossed", ""])
      expect(readAction(action)).toEqual({ outcome: null, continuedIn: null })
  })
})

describe("progressRank", () => {
  it("puts bills that moved first and bills set aside last", () => {
    expect(progressRank("advanced")).toBe(progressRank("continued"))
    expect(progressRank("advanced")).toBeLessThan(progressRank("pending"))
    expect(progressRank("pending")).toBe(progressRank(null))
    expect(progressRank(null)).toBeLessThan(progressRank("study"))
    expect(progressRank("study")).toBe(progressRank("adverse"))
  })
})
