import { progressReader } from "./progress"
import type { ThreadBill } from "../../functions/src/shared"

const bill = (id: string, history: [string, string][]): ThreadBill => ({
  id,
  title: `An Act about ${id}`,
  actions: history.map(([, action]) => action),
  branches: history.map(([branch]) => branch)
})

const bills = new Map(
  [
    // Heard and no more.
    bill("H1", [["Joint", "Hearing scheduled for 04/09/2025"]]),
    // Folded into a redraft that both chambers passed and the Governor signed.
    bill("H2", [["House", "Accompanied a new draft, see H9"]]),
    bill("S2", [["Senate", "Accompanied a new draft, see H9"]]),
    bill("H9", [
      ["House", "New draft of H2 and S2"],
      ["House", "Passed to be engrossed"],
      ["Senate", "Passed to be engrossed"],
      ["Executive", "Signed by the Governor, Chapter 12 of the Acts of 2025"]
    ]),
    // Reported, then passed by the House alone.
    bill("H3", [
      ["House", "Bill reported favorably by committee"],
      ["House", "Passed to be engrossed"]
    ]),
    // Sent to study.
    bill("H4", [["House", "Accompanied a study order, see H50"]]),
    bill("H50", [
      ["House", "Accompanied by H4"],
      ["House", "Passed to be engrossed"]
    ]),
    // Initiative petitions: one with the voters' approval on its own record,
    // one with it on its ballot question's alone, and one with neither.
    bill("H5", [
      [
        "House",
        "Referred to the Special Joint Committee on Initiative Petitions"
      ],
      ["House", "Placed on file"],
      [
        "Joint",
        "Approved by people at state election, Chapter 282 of the Acts of 2026"
      ]
    ]),
    {
      ...bill("H6", [
        [
          "House",
          "Referred to the Special Joint Committee on Initiative Petitions"
        ],
        ["House", "Placed on file"]
      ]),
      ballot: {
        id: "23-00",
        electionYear: 2024,
        ballotStatus: "accepted" as const,
        ballotQuestionNumber: 3
      }
    },
    bill("H7", [
      [
        "House",
        "Referred to the Special Joint Committee on Initiative Petitions"
      ],
      ["House", "Placed on file"]
    ])
  ].map(b => [b.id, b])
)

describe("progressReader", () => {
  const progress = progressReader(bills)

  it("counts the bills that got at least as far as each step", () => {
    expect(progress(["H1", "H2", "S2", "H3", "H4"])).toEqual({
      heard: 5,
      reported: 3,
      passedOne: 3,
      passedBoth: 2,
      law: 2,
      study: 1
    })
  })

  it("counts a bill where the number it moved to got there", () => {
    expect(progress(["H2"])).toMatchObject({ heard: 1, law: 1 })
  })

  it("does not carry a bill on through the study order it was sent to", () => {
    expect(progress(["H4"])).toEqual({
      heard: 1,
      reported: 0,
      passedOne: 0,
      passedBoth: 0,
      law: 0,
      study: 1
    })
  })

  it("counts a petition the voters approved as law, and as no step it never took", () => {
    expect(progress(["H5", "H6", "H7"])).toEqual({
      heard: 3,
      reported: 0,
      passedOne: 0,
      passedBoth: 0,
      law: 2,
      study: 0
    })
  })

  it("counts nothing for no bills, and a bill MAPLE has no copy of as heard", () => {
    expect(progress([])).toMatchObject({ heard: 0, reported: 0, study: 0 })
    expect(progress(["H77"])).toMatchObject({ heard: 1, reported: 0 })
  })
})
