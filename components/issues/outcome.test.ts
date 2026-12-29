import { latestEntry, plainAction, progressRank, readAction } from "./outcome"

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
    ["New draft substituted, see S3116", "S3116"],
    ["Reported by H5350", "H5350"],
    ["Reported S3315", "S3315"]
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

// A hearing notice as the legislature records one, markup included.
const notice =
  'Hearing rescheduled to 04/29/2025 from 10:00 AM-01:00 PM in A-2 and Virtual<br> <span style="color: blue; font-style: italic;">Hearing updated to New End Time</span>'

describe("plainAction", () => {
  it("drops the markup a hearing notice carries", () => {
    expect(plainAction(notice)).toBe(
      "Hearing rescheduled to 04/29/2025 from 10:00 AM-01:00 PM in A-2 and Virtual Hearing updated to New End Time"
    )
  })

  it("leaves an action with no markup as it is", () => {
    expect(plainAction("Accompanied a new draft, see H4343")).toBe(
      "Accompanied a new draft, see H4343"
    )
  })
})

describe("latestEntry", () => {
  const entries = (...actions: string[]) => actions.map(Action => ({ Action }))

  it("is the last entry of the history", () => {
    expect(
      latestEntry(
        entries(
          "Referred to the committee on Financial Services",
          "Senate concurred",
          "Accompanied a new draft, see H4343"
        )
      )?.Action
    ).toBe("Accompanied a new draft, see H4343")
    expect(latestEntry([])).toBeUndefined()
  })

  it("reads the committee's decision when a hearing notice was filed after it", () => {
    expect(
      latestEntry(
        entries(
          "Referred to the committee on Financial Services",
          "Accompanied a new draft, see H4343",
          notice
        )
      )?.Action
    ).toBe("Accompanied a new draft, see H4343")
  })

  it("keeps a hearing notice that follows no decision", () => {
    expect(
      latestEntry(
        entries(
          "Referred to the committee on Financial Services",
          "Senate concurred",
          notice
        )
      )?.Action
    ).toBe(notice)
    expect(latestEntry(entries(notice))?.Action).toBe(notice)
  })
})
