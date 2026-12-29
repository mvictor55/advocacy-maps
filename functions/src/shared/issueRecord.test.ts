import {
  alsoIn,
  CHECKED_PLACES,
  committeeInText,
  MOST_PLACES,
  opensTo,
  placesOf,
  RECORD_ISSUES,
  SECOND_PLACES,
  sentToCommittee,
  showsRecord
} from "./issueRecord"
import { isIssue, issueOf } from "./issues"

describe("the issues that show the record", () => {
  it("are Housing and Taxes, and each is an issue", () => {
    expect(RECORD_ISSUES).toEqual(["housing", "taxes"])
    expect(RECORD_ISSUES.every(isIssue)).toBe(true)
    expect(showsRecord("housing")).toBe(true)
    expect(showsRecord("energy")).toBe(false)
  })
})

describe("second places", () => {
  it("are only those approved, each heard by the second issue's committee", () => {
    expect(SECOND_PLACES).toEqual([
      { about: "housing", heardBy: ["J26"], also: "taxes" }
    ])
    for (const { heardBy, also } of SECOND_PLACES)
      for (const code of heardBy)
        expect(issueOf(also).committees).toContain(code)
  })

  it("puts a housing proposal the Revenue committee heard in Taxes too", () => {
    expect(alsoIn("housing", ["J26"])).toEqual(["taxes"])
    expect(alsoIn("housing", ["J28", "J26"])).toEqual(["taxes"])
    expect(alsoIn("housing", ["J19"])).toEqual([])
    expect(alsoIn("energy", ["J26"])).toEqual([])
    expect(opensTo("taxes", "housing")).toBe(true)
    expect(opensTo("taxes", "energy")).toBe(false)
    expect(opensTo("housing", "taxes")).toBe(false)
  })
})

describe("placesOf", () => {
  it("has the committee's issue by the record, and the part by MAPLE", () => {
    expect(placesOf(["J26"], { issue: "housing", part: 5240 })).toEqual([
      { issue: "taxes", committeeCode: "J26" },
      { issue: "housing", part: 5240 }
    ])
  })

  it("has both even where they are one issue", () => {
    expect(placesOf(["J28"], { issue: "housing", part: 5240 })).toEqual([
      { issue: "housing", committeeCode: "J28" },
      { issue: "housing", part: 5240 }
    ])
  })

  it("does not count committees that take every subject", () => {
    // Senate Ways and Means, House Rules, and one of no code.
    expect(placesOf(["S30", "H33", null], { issue: "taxes", part: 1 })).toEqual(
      [{ issue: "taxes", part: 1 }]
    )
  })

  it("keeps three at most, MAPLE's among them", () => {
    const places = placesOf(["J26", "J19", "J10", "J28"], {
      issue: "energy",
      part: 7
    })
    expect(places).toHaveLength(MOST_PLACES)
    expect(places.map(place => place.issue)).toEqual([
      "taxes",
      "courts",
      "energy"
    ])
  })
})

it("says of no proposal that a person checked it", () => {
  expect(CHECKED_PLACES.size).toBe(0)
})

describe("sentToCommittee", () => {
  const subject = (name: string) => ({ name, general: false })
  it.each([
    ["Referred to the committee on Revenue", subject("Revenue")],
    ["Referred to the committee on The Judiciary", subject("Judiciary")],
    ["Discharged to the committee on Housing", subject("Housing")],
    [
      "Reported, referred to the committee on Joint Rules, reported, rules suspended and referred to the committee on Public Service",
      subject("Public Service")
    ],
    [
      "Bill reported favorably by committee and referred to the committee on Health Care Financing",
      subject("Health Care Financing")
    ],
    [
      "Read; and referred to the committee on House Ways and Means",
      { name: "House Ways and Means", general: true }
    ],
    [
      "Discharged to the committee on House Rules",
      { name: "House Rules", general: true }
    ],
    ["Reported from the committee on Housing", null],
    ["Senate concurred", null]
  ])("reads %s", (action, sent) => {
    expect(sentToCommittee(action)).toEqual(sent)
  })
})

describe("committeeInText", () => {
  it.each([
    ["Joint Committee on Revenue", "Revenue Committee"],
    ["Joint Committee on the Judiciary", "Judiciary Committee"],
    ["Senate Committee on Ways and Means", "Senate Ways and Means Committee"],
    ["Housing", "Housing Committee"],
    [
      "Special Joint Committee on Initiative Petitions",
      "Special Joint Committee on Initiative Petitions"
    ]
  ])("writes %s as %s", (name, text) => {
    expect(committeeInText(name)).toBe(text)
  })
})
