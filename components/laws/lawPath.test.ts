import type { DatedAction } from "../issues/journey"
import {
  isWhole,
  lawPathOf,
  monthsBetween,
  PathBill,
  versionOf
} from "./lawPath"

// Lines as the Legislature words them, on invented bills.
const bill = (
  id: string,
  sponsor: string | null,
  lines: [string, string, string][]
): PathBill => ({
  id,
  title: "An Act relative to widgets",
  sponsor,
  history: lines.map(
    ([date, branch, action]): DatedAction => ({
      date: `${date}T00:00:00`,
      branch,
      action
    })
  )
})

const NOW = Date.parse("2026-12-30")

const filed = bill("H10", "Ada Example", [
  ["2025-02-27", "House", "Referred to the committee on Education"],
  [
    "2025-09-01",
    "Joint",
    "Hearing scheduled for 09/16/2025 from 11:00 AM-05:00 PM in A-1"
  ],
  ["2025-10-20", "House", "Accompanied a new draft, see H40"]
])
const filedToo = bill("H11", "Ben Example", [
  ["2025-02-27", "House", "Referred to the committee on Education"],
  ["2025-10-20", "House", "Accompanied a new draft, see H40"]
])
const draft = bill("H40", "Joint Committee on Education", [
  ["2025-10-20", "House", "Reported from the committee on Education"],
  ["2025-10-20", "House", "New draft of H10 and H11"],
  ["2025-10-29", "House", "Published as amended, see H41"]
])
const passed = bill("H41", null, [
  ["2025-10-29", "House", "H40, published as amended"],
  [
    "2025-10-29",
    "House",
    "Passed to be engrossed - 155 YEAS to 0 NAYS (See YEA and NAY No. 104)"
  ],
  [
    "2026-01-29",
    "Senate",
    "Passed to be engrossed -see Roll Call #131 (Yeas 38 to Nays 0)"
  ],
  ["2026-02-11", "House", "Committee of conference appointed - (A-B-C)"],
  [
    "2026-02-12",
    "Senate",
    "Committee of conference appointed (D-E-F), in concurrence"
  ],
  ["2026-06-17", "House", "Reported by H50"]
])
const senateText = bill("S20", "Senate Committee on Ways and Means", [
  [
    "2026-01-22",
    "Senate",
    "Reported from the committee on Senate Ways and Means"
  ],
  ["2026-01-22", "Senate", "Recommended new text for H41"]
])
const senatePassed = bill("S21", null, [
  ["2026-01-29", "Senate", "Text of S20, reprinted as amended"],
  ["2026-01-29", "Senate", "See H41"]
])
const report = bill("H50", "Widget Safety", [
  ["2026-06-17", "House", "Reported from the committee of conference"],
  ["2026-06-17", "House", "Reported on H41"],
  [
    "2026-06-17",
    "House",
    "Committee of conference report accepted - 153 YEAS to 0 NAYS (See YEA and NAY No. 217)"
  ],
  [
    "2026-06-18",
    "Senate",
    "Committee of conference report accepted, in concurrence"
  ],
  ["2026-06-18", "House", "Enacted"],
  ["2026-06-18", "Senate", "Enacted -see Roll Call #195 (Yeas 39 to Nays 0)"]
])

const law = {
  bill: "H50",
  approved: "2026-06-26",
  type: "statewide" as const
}
const path = lawPathOf(
  law,
  [report, passed, senatePassed, senateText, draft, filed, filedToo],
  NOW
)

describe("lawPathOf", () => {
  it("tells the way from the first bills to the law in order", () => {
    expect(path.map(s => [s.date, s.kind])).toEqual([
      ["2025-02-27", "filed"],
      ["2025-09-16", "hearing"],
      ["2025-10-20", "draft"],
      ["2025-10-29", "passed"],
      ["2026-01-22", "text"],
      ["2026-01-29", "passed"],
      ["2026-02-11", "named"],
      ["2026-06-17", "conference"],
      ["2026-06-18", "agreed"],
      ["2026-06-18", "enacted"],
      ["2026-06-26", "law"]
    ])
  })

  it("gathers the bills filed on one day, with their sponsors", () => {
    expect(path[0]).toMatchObject({
      bills: [
        { id: "H10", sponsor: "Ada Example" },
        { id: "H11", sponsor: "Ben Example" }
      ]
    })
  })

  it("joins a chamber's vote with the number its changes were printed under", () => {
    expect(path[3]).toMatchObject({
      chamber: "House",
      as: "H41",
      tally: { yeas: 155, nays: 0 }
    })
    expect(path[5]).toMatchObject({
      chamber: "Senate",
      as: "S21",
      tally: { yeas: 38, nays: 0 }
    })
  })

  it("puts both chambers' last votes in one step, with a count where one is on record", () => {
    expect(path[9]).toMatchObject({
      votes: [
        { chamber: "House", tally: null },
        { chamber: "Senate", tally: { yeas: 39, nays: 0 } }
      ]
    })
  })

  it("quotes the lines each step is read from", () => {
    expect(path[2].said.map(s => s.action)).toEqual([
      "Reported from the committee on Education",
      "New draft of H10 and H11"
    ])
  })

  it("ends with the law where MAPLE's copy of the record stops short", () => {
    const short = lawPathOf({ ...law, bill: "H10" }, [filed], NOW)
    expect(short[short.length - 1]).toMatchObject({ kind: "law", said: [] })
    expect(isWhole(law, short)).toBe(false)
    expect(isWhole(law, path)).toBe(true)
  })

  it("leaves out a hearing still to come, or one that was canceled", () => {
    expect(
      lawPathOf(law, [filed], Date.parse("2025-09-10")).some(
        s => s.kind === "hearing"
      )
    ).toBe(false)
    const canceled = {
      ...filed,
      history: [
        ...filed.history.slice(0, 2),
        {
          date: "2025-09-10",
          branch: "Joint",
          action: "Hearing canceled – new hearing TBD"
        }
      ]
    }
    expect(
      lawPathOf(law, [canceled], NOW).some(s => s.kind === "hearing")
    ).toBe(false)
  })

  it("says when the Legislature left a petition to the voters", () => {
    const petition = bill("H60", null, [
      [
        "2026-02-05",
        "House",
        "Referred to the Special Joint Committee on Initiative Petitions"
      ],
      ["2026-05-07", "House", "Placed on file"]
    ])
    expect(
      lawPathOf(
        { bill: "H60", approved: "2026-11-03", type: "ballot" },
        [petition],
        NOW
      ).map(s => s.kind)
    ).toEqual(["filed", "notEnacted", "law"])
  })
})

describe("versionOf", () => {
  it("tells a text offered to replace the other chamber's from a new draft", () => {
    expect(versionOf(senateText)).toMatchObject({
      kind: "text",
      by: { committee: "Senate Ways and Means" },
      replaces: ["H41"]
    })
    expect(versionOf(draft)).toMatchObject({
      kind: "draft",
      by: { committee: "Education" },
      from: ["H10", "H11"]
    })
  })

  it("does not take a version that was amended later for the amended one", () => {
    const reported = bill("H57", "House Committee on Ways and Means", [
      [
        "2025-02-06",
        "House",
        "Reported by the committee on House Ways and Means"
      ],
      ["2025-02-06", "House", "Published as amended, see H58"]
    ])
    expect(versionOf(reported).kind).toBe("draft")
  })

  it("knows a member's own substitute, and a section the Governor sent back", () => {
    expect(
      versionOf(
        bill("H71", "Cam Example", [
          ["2026-06-04", "House", "Substituted for H70"]
        ])
      )
    ).toMatchObject({ kind: "substitute", from: ["H70"] })
    expect(
      versionOf(
        bill("H80", "NONE", [
          [
            "2025-07-04",
            "House",
            "Enacted as section 29 of the General Appropriation Bill, see H79"
          ]
        ])
      )
    ).toMatchObject({ kind: "split", from: ["H79"] })
  })
})

describe("monthsBetween", () => {
  it("counts to the nearest month", () => {
    expect(monthsBetween("2025-02-27", "2026-06-26")).toBe(16)
    expect(monthsBetween("2025-02-27", "2025-03-05")).toBe(0)
  })
})
