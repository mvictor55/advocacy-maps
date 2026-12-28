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
    expect(issues[0].hearings).toEqual([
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
        hearing(5419, "J28", "Seasonal Communities, EOHLC, Misc", ["H1"]),
        // A blank title, and still a part of the issue by its plain name.
        hearing(5240, "J28", "Bill No", ["H1", "H2"]),
        hearing(3, "J28", "Late Files", ["H2"])
      ]
    )
    expect(issues[0].hearings).toEqual([
      { id: 5240, name: "Affordable housing", count: 2 },
      { id: 5419, name: "Emergency shelter and seasonal communities", count: 1 }
    ])
  })

  it("lists two hearings of one name once, opening the one that heard the most", () => {
    // Both are "Land use, zoning and permitting", which Housing lists too.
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
    const housing = issues.find(issue => issue.key === "housing")!
    expect(housing.hearings).toEqual([
      { id: 5297, name: "Land use, zoning and permitting", count: 3 }
    ])
  })

  it("does not cut a long title off mid-word", () => {
    const cut = `${"Roads and bridges, ".repeat(5)}ferri`
    expect(cut).toHaveLength(100)
    const { issues } = groupBillsByIssue(
      ["H1"],
      [hearing(1, "J28", cut, ["H1"])]
    )
    expect(issues[0].hearings[0].name).toBe(
      `${"Roads and bridges, ".repeat(5).slice(0, -2)}…`
    )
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
