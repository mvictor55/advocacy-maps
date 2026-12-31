import {
  alsoIn,
  chosenFor,
  chosenIn,
  committeeInText,
  opensTo,
  placesOf,
  RECORD_ISSUES,
  sentToCommittee,
  showsRecord
} from "./issueRecord"
import { ISSUES, isIssue } from "./issues"
import { sortedByNumber } from "./index"

describe("the issues that show the record", () => {
  it("are all of them", () => {
    expect(RECORD_ISSUES).toHaveLength(27)
    expect(RECORD_ISSUES).toEqual(ISSUES.map(({ key }) => key))
    expect(RECORD_ISSUES.every(isIssue)).toBe(true)
    expect(ISSUES.every(({ key }) => showsRecord(key))).toBe(true)
    expect(showsRecord("ballot")).toBe(false)
  })
})

describe("second places", () => {
  it("are the issues of the committees that heard a proposal", () => {
    expect(alsoIn(["housing"], ["J26"])).toEqual(["taxes"])
    expect(alsoIn(["housing"], ["J28", "J26", "J26"])).toEqual(["taxes"])
    expect(alsoIn(["energy"], ["J26", "J19"])).toEqual(["taxes", "courts"])
  })

  it("are none where only its own issue's committee heard it, or one that takes every subject", () => {
    expect(alsoIn(["housing"], ["J28"])).toEqual([])
    expect(alsoIn(["housing"], ["S30", null])).toEqual([])
    expect(alsoIn(["housing"], [])).toEqual([])
    expect(alsoIn(["housing", "taxes"], ["J26"])).toEqual([])
  })

  it("open to their parts on the Taxes page, for Housing", () => {
    expect(opensTo("taxes", "housing")).toBe(true)
    expect(opensTo("taxes", "energy")).toBe(false)
    expect(opensTo("housing", "taxes")).toBe(false)
  })
})

describe("the second places MAPLE chose", () => {
  const all = ISSUES.flatMap(({ key }) =>
    chosenFor(194, key).map(id => [id, key] as const)
  )

  it("are found from either side, in their session alone", () => {
    expect(all).toHaveLength(48)
    for (const [id, issue] of all) expect(chosenIn(194, [id])).toEqual([issue])
    expect(chosenIn(194, ["S5031", "H5031"])).toEqual(["housing"])
    expect(chosenIn(195, ["H1892"])).toEqual([])
  })

  it("are never the issue a proposal is sorted under", async () => {
    const { places } = await sortedByNumber(194)
    for (const [id, issue] of all) {
      const sorted = places.get(id)?.map(place => place.issue)
      expect(sorted).toBeDefined()
      expect(sorted).not.toContain(issue)
    }
  })

  it("come after the record's and those it was sorted into", () => {
    const own = [{ issue: "housing", part: 1 }] as const
    expect(placesOf(["J26"], own, ["energy"])).toEqual([
      { issue: "taxes", committeeCode: "J26" },
      { issue: "housing", part: 1 },
      { issue: "energy", chosen: true }
    ])
    expect(placesOf(["J26"], own, ["taxes"])).toHaveLength(2)
  })
})

describe("placesOf", () => {
  it("has the committee's issue by the record, and the sub-issue by MAPLE", () => {
    expect(placesOf(["J26"], [{ issue: "housing", part: 5240 }])).toEqual([
      { issue: "taxes", committeeCode: "J26" },
      { issue: "housing", part: 5240 }
    ])
  })

  it("has both even where they are one issue", () => {
    expect(placesOf(["J28"], [{ issue: "housing", part: 5240 }])).toEqual([
      { issue: "housing", committeeCode: "J28" },
      { issue: "housing", part: 5240 }
    ])
  })

  it("does not count committees that take every subject", () => {
    // Senate Ways and Means, House Rules, and one of no code.
    expect(
      placesOf(["S30", "H33", null], [{ issue: "taxes", part: 1 }])
    ).toEqual([{ issue: "taxes", part: 1 }])
  })

  it("has every sub-issue, and which of them a person checked", () => {
    expect(
      placesOf(
        ["J28"],
        [
          { issue: "housing", part: 5240, checked: true },
          { issue: "housing", part: 5367 },
          { issue: "taxes", part: 7 },
          { issue: "energy", part: 9 }
        ]
      )
    ).toEqual([
      { issue: "housing", committeeCode: "J28" },
      { issue: "housing", part: 5240, checked: true },
      { issue: "housing", part: 5367 },
      { issue: "taxes", part: 7 },
      { issue: "energy", part: 9 }
    ])
  })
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
