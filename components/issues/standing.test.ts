import { endIn, endOf, standingOf, statusKey, statusWords } from "./standing"

describe("standingOf", () => {
  it("groups the steps a proposal can reach", () => {
    expect(standingOf("law", null)).toBe("law")
    expect(standingOf("passedOne", null)).toBe("passed")
    expect(standingOf("passedBoth", null)).toBe("passed")
    expect(standingOf("conference", null)).toBe("passed")
    expect(standingOf("reported", null)).toBe("advanced")
    expect(standingOf("hearing", null)).toBe("waiting")
    expect(standingOf("filed", null)).toBe("waiting")
  })

  it("sets aside what one committee reported and another sent to study", () => {
    expect(standingOf("reported", "study")).toBe("aside")
    expect(statusKey("reported", "study")).toBe("study")
    expect(standingOf("hearing", "adverse")).toBe("aside")
    expect(statusKey("hearing", "adverse")).toBe("adverse")
  })

  it("does not set aside what a chamber passed or what became law", () => {
    expect(standingOf("passedOne", "study")).toBe("passed")
    expect(statusKey("passedOne", "study")).toBe("passedOne")
    expect(standingOf("law", "study")).toBe("law")
  })
})

describe("endIn", () => {
  it("reads how a bill's latest action set it aside", () => {
    expect(endIn("Accompanied a study order, see H4714")).toBe("study")
    expect(endIn("Bill reported adversely by committee")).toBe("adverse")
    expect(endIn("Bill reported favorably by committee")).toBeNull()
    expect(endIn(null)).toBeNull()
  })
})

describe("statusWords", () => {
  it("says what a session's end made of a proposal still waiting", () => {
    expect(statusWords("hearing", null, false)).toBe("billStatus:waiting.heard")
    expect(statusWords("hearing", null, true)).toBe("billStatus:over.heard")
    expect(statusWords("filed", null, false)).toBe(
      "billStatus:waiting.inCommittee"
    )
    expect(statusWords("filed", null, true)).toBe("billStatus:over.inCommittee")
    expect(statusWords("reported", "study", true)).toBe(
      "billStatus:stage.study"
    )
    expect(statusWords("law", null, true)).toBe("billStatus:stage.law")
  })
})

describe("endOf", () => {
  const bill = (outcome: "study" | "adverse" | "advanced" | null) => ({
    outcome
  })
  it("goes by the bill that carries the thread, else by every bill heard", () => {
    expect(endOf({ carriedBy: bill("study"), heard: [bill("advanced")] })).toBe(
      "study"
    )
    expect(
      endOf({ carriedBy: bill(null), heard: [bill("study"), bill("study")] })
    ).toBe("study")
    expect(
      endOf({ carriedBy: bill(null), heard: [bill("study"), bill(null)] })
    ).toBeNull()
  })
})
