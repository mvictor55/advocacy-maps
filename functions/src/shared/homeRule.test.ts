import { homeRuleAmong, localApproval } from "./homeRule"
import type { ThreadBill } from "./lineage"
import { readVersions } from "./proposals"

describe("localApproval", () => {
  // The Legislature's own words over bills of the 194th.
  it.each([
    [
      "Substituted by the House, on motion of Mr. Walsh of Peabody, for a bill with the same title (House, No. 4924) [Local Approval Received]. July 16, 2026.",
      "notation"
    ],
    [
      "By Representative Pond, a petition (accompanied by bill, House, No. 9001) of Ada Pond (by vote of the town). [Local Approval Received.]",
      "notation"
    ],
    [
      "By Representative Pond, a petition (accompanied by bill, House, No. 9002) of Ada Pond (with the approval of the mayor and city council) that the city be authorized to lease land.",
      "statement"
    ],
    [
      "By Representative Pond, a petition (accompanied by bill, House, No. 9003) of Ada Pond (with the approval of the county commissioners) for creditable service.",
      null
    ],
    [
      "By Representative Pond, a petition of Ada Pond relative to home rule petitions.",
      null
    ],
    ["", null]
  ])("reads %s", (pinslip, basis) => {
    expect(localApproval({ type: "Bill", pinslip })).toBe(basis)
  })

  it("passes over a study order, which quotes the petitions in it", () => {
    const pinslip = "petition (by vote of the town) [Local Approval Received.]"
    for (const type of ["Order", "Extension Order"])
      expect(localApproval({ type, pinslip })).toBeNull()
  })
})

describe("homeRuleAmong", () => {
  const bills = (approval: Record<string, "notation" | null>) =>
    Object.entries(approval).map(([id, approval]) => ({ id, approval }))
  const among = (
    approval: Record<string, "notation" | null>,
    from: Record<string, string[]>
  ) =>
    homeRuleAmong(
      bills(approval),
      b => b.approval,
      id => from[id] ?? []
    )

  it("follows a petition through every version of it", () => {
    const { petitions } = among(
      { H3: null, H2: null, H1: "notation", H4: null },
      { H3: ["H2"], H2: ["H1"] }
    )
    expect(Object.fromEntries(petitions)).toEqual({
      H1: "notation",
      H2: "earlier",
      H3: "earlier"
    })
  })

  it("leaves one written from petitions and other bills for a person", () => {
    const { petitions, mixed } = among(
      { H1: "notation", H2: null, H3: null },
      { H3: ["H1", "H2"] }
    )
    expect([...petitions.keys()]).toEqual(["H1"])
    expect(mixed).toEqual(["H3"])
  })

  it("comes to an end where the record goes round", () => {
    const { petitions } = among(
      { H1: null, H2: null },
      { H1: ["H2"], H2: ["H1"] }
    )
    expect(petitions.size).toBe(0)
  })
})

describe("a proposal that is a home rule petition", () => {
  const bill = (
    id: string,
    actions: string[],
    over: Partial<ThreadBill> = {}
  ): [string, ThreadBill] => [
    id,
    { id, title: `An Act on ${id}`, actions, proposal: [id], ...over }
  ]

  it("goes by the new draft's own bill, not one it was put in for later", () => {
    const versions = readVersions(
      new Map([
        bill("H9001", ["New draft substituted, see H9002"], {
          approval: "notation"
        }),
        bill("H9002", ["New draft of H9001"]),
        bill("S9003", [
          "Amended by substitution of bill with the same title, see H9002"
        ])
      ])
    )
    expect(versions.movesInto("H9002")).toHaveLength(2)
    expect(versions.isHomeRule("H9002")).toBe(true)
  })

  it("has the senator's name in a new draft, and the Senate's own text left out", () => {
    const versions = readVersions(
      new Map([
        bill("S9001", ["New draft (Pond) substituted, see S9002"], {
          approval: "notation"
        }),
        bill("S9002", ["New draft (Pond) of S9001"]),
        // The same text, filed without the note.
        bill("H9003", [], { proposal: ["H9003", "S9004"] }),
        bill("S9004", [], {
          proposal: ["H9003", "S9004"],
          approval: "statement"
        }),
        bill("H9005", ["Accompanied a study order, see H9006"])
      ])
    )
    expect(versions.isHomeRule("S9002")).toBe(true)
    expect(versions.isHomeRule("H9003")).toBe(true)
    expect(versions.isHomeRule("H9005")).toBe(false)
  })
})
