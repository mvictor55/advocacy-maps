import { OTHER_PART, subIssuesOf } from "functions/src/shared"
import { groupBillsByIssue, HeardAt } from "./billsByIssue"

// J28 is the Housing committee, J14 Education (functions/src/shared/subIssues.ts).
const hearing = (
  id: number,
  committeeCode: string,
  label: string,
  billIds: string[]
): HeardAt => ({
  id,
  committee: "Joint Committee",
  committeeCode,
  label,
  billIds
})

describe("groupBillsByIssue", () => {
  const hearings = [
    hearing(1, "J28", "Rent and evictions", ["H1", "H2", "S9"]),
    hearing(2, "J28", "Zoning", ["H2", "H3"]),
    hearing(3, "J28", "Late Files", ["H4"]),
    hearing(4, "J14", "School funding", ["H5", "S8"]),
    hearing(5, "J99", "Something else", ["H6"])
  ]

  it("counts each bill once under the issue whose hearings heard it", () => {
    const { issues } = groupBillsByIssue(
      ["H1", "H2", "H3", "H4", "H5"],
      hearings
    )
    expect(issues.map(i => [i.key, i.count])).toEqual([
      ["housing", 4],
      ["schools", 1]
    ])
  })

  it("lists the hearings named for a subject, the fullest first", () => {
    const { issues } = groupBillsByIssue(["H1", "H2", "H3", "H4"], hearings)
    expect(issues[0].parts).toEqual([
      { id: 1, name: "Rent and evictions", count: 2 },
      { id: 2, name: "Zoning", count: 2 }
    ])
  })

  // Hearings of the 2025-2026 session the standing list of sub-issues has
  // plain names for (functions/src/shared/subIssues.ts).
  it("names a hearing by its plain name where the list has one", () => {
    const { issues } = groupBillsByIssue(
      ["H1", "H2"],
      [
        hearing(5187, "J11", "Property", ["H1"]),
        // A blank title, and still a part of the issue by its plain name.
        hearing(5372, "J11", "Bill No", ["H1", "H2"]),
        hearing(3, "J11", "Late Files", ["H2"])
      ]
    )
    // Transportation lists the hearing on auto insurance too.
    const insurance = issues.find(issue => issue.key === "insurance")!
    expect(insurance.parts).toEqual([
      { id: 5372, name: "Home insurance", count: 2 },
      { id: 5187, name: "Auto insurance", count: 1 }
    ])
  })

  it("lists two hearings of one name once, opening the one that heard the most", () => {
    // Both are "Land use, zoning and permitting".
    const { issues } = groupBillsByIssue(
      ["H1", "H2", "H3"],
      [
        hearing(5291, "J10", "Land Use, Zoning, Permitting", ["H1"]),
        hearing(5297, "J10", "Home rules, municipal finance", [
          "H1",
          "H2",
          "H3"
        ])
      ]
    )
    const towns = issues.find(issue => issue.key === "local-government")!
    expect(towns.parts).toEqual([
      { id: 5297, name: "Land use, zoning and permitting", count: 3 }
    ])
  })

  it("counts a bill someone sorted under the issues of its sub-issues alone", () => {
    const { issues, unplaced } = groupBillsByIssue(
      ["H1", "H2", "S3"],
      [
        hearing(5366, "J26", "Housing", ["H1", "H2"]),
        hearing(9, "J28", "Late Files", ["S3"])
      ],
      new Map([
        ["housing", new Map([["H1", [5240]]])],
        ["taxes", new Map([["H1", [5458]]])]
      ]),
      new Map([
        ["H1", ["housing", "taxes"]],
        ["S3", ["older-adults"]]
      ])
    )
    const countOf = (key: string) => issues.find(i => i.key === key)?.count
    expect(countOf("housing")).toBe(1)
    // H1 has a sub-issue of each, and nobody has sorted H2.
    expect(countOf("taxes")).toBe(2)
    expect(countOf("older-adults")).toBe(1)
    // The hearing of another committee is no part of older adults.
    expect(issues.find(i => i.key === "older-adults")!.parts).toEqual([])
    expect(unplaced).toBe(0)
  })

  it("does not cut a long title off mid-word", () => {
    const cut = `${"Roads and bridges, ".repeat(5)}ferri`
    expect(cut).toHaveLength(100)
    const { issues } = groupBillsByIssue(
      ["H1"],
      [hearing(1, "J28", cut, ["H1"])]
    )
    expect(issues[0].parts[0].name).toBe(
      `${"Roads and bridges, ".repeat(5).slice(0, -2)}…`
    )
  })

  it("lists the sub-issues of an issue that goes by them, in their order", () => {
    const [first, second] = subIssuesOf("housing")
    const { issues } = groupBillsByIssue(
      ["H1", "H2", "H3", "H4", "H5"],
      hearings,
      new Map([
        [
          "housing",
          new Map([
            ["H1", [OTHER_PART]],
            ["H2", [second.id, first.id]],
            ["H3", [second.id]],
            ["H4", [first.id]]
          ])
        ]
      ])
    )
    expect(issues[0]).toMatchObject({
      key: "housing",
      count: 4,
      bySubIssues: true,
      parts: [
        { id: first.id, name: first.name, count: 2 },
        { id: second.id, name: second.name, count: 2 },
        { id: OTHER_PART, name: null, count: 1 }
      ]
    })
    // Another issue beside it still goes by its hearings.
    expect(issues[1]).toMatchObject({
      key: "schools",
      bySubIssues: false,
      parts: [{ id: 4, name: "School funding", count: 1 }]
    })
  })

  it("counts the bills no issue's hearing has heard", () => {
    const grouped = groupBillsByIssue(["H1", "H6", "H7"], hearings)
    expect(grouped.issues.map(i => i.key)).toEqual(["housing"])
    expect(grouped.unplaced).toBe(2)
  })

  it("has nothing for a legislator with no bills", () => {
    expect(groupBillsByIssue([], hearings)).toEqual({ issues: [], unplaced: 0 })
  })
})
