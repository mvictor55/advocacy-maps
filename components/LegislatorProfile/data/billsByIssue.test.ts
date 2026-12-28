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

  it("counts the bills no issue's hearing has heard", () => {
    const grouped = groupBillsByIssue(["H1", "H6", "H7"], hearings)
    expect(grouped.issues.map(i => i.key)).toEqual(["housing"])
    expect(grouped.unplaced).toBe(2)
  })

  it("has nothing for a legislator with no bills", () => {
    expect(groupBillsByIssue([], hearings)).toEqual({ issues: [], unplaced: 0 })
  })
})
