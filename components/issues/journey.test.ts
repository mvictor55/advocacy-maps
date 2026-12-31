import { journeyOf, kindOf } from "./journey"
import { PRIMARY_CARE } from "./primaryCare.fixture"

describe("kindOf", () => {
  it("reads the lines a proposal is followed by", () => {
    expect(kindOf("Bill reported favorably by committee", "Senate")).toBe(
      "reported"
    )
    expect(kindOf("Accompanied a new draft, see H4746", "House")).toBe("moved")
    expect(kindOf("Accompanied a study order, see H4714", "House")).toBe(
      "study"
    )
    expect(kindOf("Committee recommended ought NOT to pass", "House")).toBe(
      "adverse"
    )
    expect(kindOf("Passed to be engrossed", "House")).toBe("passed")
    expect(
      kindOf("Enacted - 151 YEAS to 0 NAYS (See YEA and NAY No. 270)", "House")
    ).toBe("enacted")
    expect(
      kindOf("Committee of conference appointed (Alder-Birch-Rowe)", "Senate")
    ).toBe("conference")
    expect(
      kindOf(
        "Signed by the Governor, Chapter 20 of the Acts of 2026",
        "Executive"
      )
    ).toBe("law")
  })

  it("reads the voters' approval, and what ends only the Legislature's part", () => {
    expect(
      kindOf(
        "Approved by people at state election, Chapter 282 of the Acts of 2026",
        "Joint"
      )
    ).toBe("law")
    expect(kindOf("Placed on file", "House")).toBe("onFile")
    expect(kindOf("Placed on file", "House", true)).toBe("notEnacted")
  })

  it("reads a vote before a move, and a move before a report", () => {
    expect(
      kindOf(
        "Read third, amended by substitution of a new text (S2722) and passed to be engrossed",
        "Senate"
      )
    ).toBe("passed")
    expect(
      kindOf(
        "Committee recommended ought to pass with an amendment, substituting a new draft, see S3116",
        "Senate"
      )
    ).toBe("moved")
  })

  it("leaves the rest to the bill's own page", () => {
    expect(kindOf("Read second", "Senate")).toBeNull()
    expect(kindOf("Amendment #7 (Lind) rejected", "Senate")).toBeNull()
    expect(
      kindOf(
        "Amendment #37 (Rowe) rejected -see Roll Call #193 (Yeas 5 to Nays 33)",
        "Senate"
      )
    ).toBeNull()
    expect(
      kindOf("Hearing scheduled for 05/12/2025 from 01:00 PM", "Joint")
    ).toBeNull()
    // Passed to be engrossed by a branch that is neither chamber is not read.
    expect(kindOf("Passed to be engrossed", "Joint")).toBeNull()
  })
})

describe("journeyOf, on the primary care thread", () => {
  const steps = journeyOf(PRIMARY_CARE, [
    { id: 5162, date: "2025-05-12T13:00:00", heard: ["S867"] }
  ])

  it("tells the thread in date order, the hearing among its steps", () => {
    expect(steps.map(s => [s.date, s.kind, s.bills.join(" ")])).toEqual([
      ["2025-05-12", "hearing", "S867"],
      ["2025-06-16", "reported", "S867"],
      ["2026-06-11", "moved", "S867"],
      ["2026-06-11", "reported", "S3116"],
      ["2026-06-18", "moved", "S3116"],
      ["2026-06-18", "passed", "S3141"],
      ["2026-07-30", "moved", "S3141"],
      ["2026-07-30", "moved", "S3141"],
      ["2026-07-30", "passed", "S3141"],
      ["2026-07-30", "moved", "H5618"],
      ["2026-07-31", "conference", "S3141"],
      ["2026-07-31", "conference", "S3141"]
    ])
  })

  it("keeps each line as recorded, and the tally a vote's line cites", () => {
    const [senate, house] = steps.filter(s => s.kind === "passed")
    expect(senate).toMatchObject({
      branch: "Senate",
      actions: [
        "Passed to be engrossed -see Roll Call #197 (Yeas 35 to Nays 4)"
      ],
      tally: { yeas: 35, nays: 4 }
    })
    expect(house).toMatchObject({
      branch: "House",
      tally: { yeas: 158, nays: 0 }
    })
    expect(steps[0]).toMatchObject({ actions: [], tally: null, branch: null })
    expect(steps[2].names).toEqual(["S3116"])
    expect(steps[1].names).toEqual([])
  })

  it("tells a move once, though both bills' records have it", () => {
    const moves = steps.filter(s => s.kind === "moved").flatMap(s => s.actions)
    expect(moves).toEqual([
      "Committee recommended ought to pass with an amendment, substituting a new draft, see S3116",
      "Reprinted, as amended, see S3141",
      "Committee recommended ought to pass with an amendment, striking out all after the enacting clause and inserting the text of H5618, and referred to the committee on House Steering, Policy and Scheduling",
      "Text of H5618, published as H5630",
      "Published as amended, see H5630"
    ])
  })
})

describe("journeyOf", () => {
  const line = (date: string | null, action: string, branch = "House") => ({
    date,
    branch,
    action
  })

  it("gives bills that took one action on one day a shared step", () => {
    const steps = journeyOf(
      [
        {
          id: "H1",
          history: [
            line("2025-06-05T00:00:00", "Accompanied a new draft, see H9")
          ]
        },
        {
          id: "H2",
          history: [
            line("2025-06-05T00:00:00", "Accompanied a new draft, see H9")
          ]
        },
        {
          id: "H9",
          history: [line("2025-06-05T00:00:00", "New draft of H1 and H2")]
        }
      ],
      []
    )
    expect(steps).toEqual([
      {
        date: "2025-06-05",
        kind: "moved",
        bills: ["H1", "H2"],
        branch: "House",
        actions: ["Accompanied a new draft, see H9"],
        tally: null,
        names: ["H9"]
      }
    ])
  })

  it("puts a line with no date last, and reads marked-up lines as text", () => {
    const steps = journeyOf(
      [
        {
          id: "H1",
          history: [
            line(null, "Accompanied a study order, see H50"),
            line(
              "2025-03-01T00:00:00",
              "Bill reported favorably<br>by committee"
            )
          ]
        }
      ],
      [
        { id: 2, date: null, heard: ["H1"] },
        { id: 1, date: "2025-02-01T10:00:00", heard: ["H1"] }
      ]
    )
    expect(steps.map(s => [s.date, s.kind, s.actions[0]])).toEqual([
      ["2025-02-01", "hearing", undefined],
      ["2025-03-01", "reported", "Bill reported favorably by committee"],
      [null, "hearing", undefined],
      [null, "study", "Accompanied a study order, see H50"]
    ])
    // A step to study names its order.
    expect(steps[3].names).toEqual(["H50"])
    // A hearing's step leads to that hearing.
    expect(steps.map(s => s.hearing)).toEqual([1, undefined, 2, undefined])
  })

  const steps = (...history: ReturnType<typeof line>[]) =>
    journeyOf([{ id: "H1", history }], []).map(s => [
      s.date,
      s.kind,
      s.actions.length
    ])

  it("tells a committee's report once, though two lines record it", () => {
    const from = "Reported from the committee on Housing"
    const on =
      "Bill reported favorably by committee and referred to the committee on Senate Ways and Means"
    const days = (a: string, b: string) =>
      steps(line(`${a}T09:07:49`, from), line(`${b}T11:24:23`, on))
    expect(days("2026-07-13", "2026-07-13")).toEqual([
      ["2026-07-13", "reported", 2]
    ])
    expect(days("2025-06-20", "2025-06-23")).toEqual([
      ["2025-06-20", "reported", 2]
    ])
    // Long after, it is another committee's.
    expect(days("2025-06-20", "2025-09-23")).toHaveLength(2)
    // And so is one that comes after the bill was sent on.
    expect(
      steps(
        line("2025-10-16T00:00:00", on),
        line("2025-10-20T00:00:00", "Committee recommended ought to pass")
      )
    ).toHaveLength(2)
  })

  it("tells of a study once, by the day the record gives", () => {
    const none = line(
      null,
      "Reported by committee to Clerk’s Office for processing, will accompany a study order"
    )
    expect(
      steps(
        none,
        line("2026-04-13T16:27:55", "Accompanied a study order, see H5352")
      )
    ).toEqual([["2026-04-13", "study", 2]])
    // With no order yet, the line without a date is all there is.
    expect(steps(none)).toEqual([[null, "study", 1]])
  })

  it("keeps apart what the two chambers did on one day", () => {
    expect(
      steps(
        line("2026-07-31T00:00:00", "Passed to be engrossed", "House"),
        line("2026-07-31T00:00:00", "Passed to be engrossed", "Senate")
      )
    ).toHaveLength(2)
  })
})
