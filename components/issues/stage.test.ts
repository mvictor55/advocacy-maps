import { stageOf, StageAction } from "./stage"

const a = (branch: string, action: string): StageAction => ({ branch, action })

describe("stageOf", () => {
  it("is the hearing for bills nothing has happened to since", () => {
    const history = [
      a("House", "Referred to the committee on Ponds"),
      a("Joint", "Hearing scheduled for 04/09/2025 from 01:00 PM-05:00 PM"),
      a("House", "Reporting date extended to Wednesday, November 12, 2025")
    ]
    expect(stageOf([history])).toBe("hearing")
    expect(stageOf([history], false)).toBe("filed")
  })

  it("does not count a study order or an adverse report as reported", () => {
    expect(
      stageOf([
        [a("House", "Accompanied a study order, see H4678")],
        [a("Senate", "Bill reported adversely by committee")],
        [a("House", "Committee recommended ought NOT to pass")]
      ])
    ).toBe("hearing")
  })

  it.each([
    "Bill reported favorably by committee and referred to the committee on House Ways and Means",
    "Committee recommended ought to pass",
    "Reported from the committee on Ponds",
    "Accompanied a new draft, see H4746"
  ])("reads %s as reported", action => {
    expect(stageOf([[a("House", action)]])).toBe("reported")
  })

  it("tells one chamber's passage from both", () => {
    const senate = a("Senate", "Passed to be engrossed -see Roll Call #71")
    const house = a("House", "Passed to be engrossed - 146 YEAS to 0 NAYS")
    expect(stageOf([[senate]])).toBe("passedOne")
    expect(stageOf([[senate, house]])).toBe("passedBoth")
    expect(stageOf([[senate], [house]])).toBe("passedBoth")
    expect(stageOf([[senate, senate]])).toBe("passedOne")
  })

  it("reads a conference and a law past both chambers", () => {
    expect(
      stageOf([
        [a("Senate", "Committee of conference appointed (three members)")]
      ])
    ).toBe("conference")
    expect(
      stageOf([
        [a("House", "Signed by the Governor, Chapter 12 of the Acts of 2026")]
      ])
    ).toBe("law")
    // By the voters, whether or not the line gives the chapter.
    for (const action of [
      "Approved by people at state election, Chapter 282 of the Acts of 2026",
      "Approved by the people at the state election"
    ])
      expect(stageOf([[a("Joint", action)]])).toBe("law")
  })

  it("reads a bill both chambers enacted as sent to the Governor", () => {
    const conference = a("House", "Committee of conference appointed")
    const laid = a("Senate", "Enacted and laid before the Governor")
    expect(stageOf([[conference], [laid]])).toBe("toGovernor")
    expect(
      stageOf([
        [laid, a("Executive", "Signed by the Governor, Chapter 9 of the Acts")]
      ])
    ).toBe("law")
  })

  it("takes a thread as far as its furthest bill", () => {
    expect(
      stageOf([
        [a("House", "Accompanied a new draft, see H9")],
        [
          a("House", "Passed to be engrossed"),
          a("Senate", "Passed to be engrossed")
        ]
      ])
    ).toBe("passedBoth")
  })
})
