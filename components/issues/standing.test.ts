import {
  asPetition,
  endOf,
  standingOf,
  statusKey,
  statusWords
} from "./standing"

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

  it("sets aside what a chamber passed only where every number was", () => {
    // `end` is null while any of its numbers is alive.
    expect(standingOf("passedOne", null)).toBe("passed")
    expect(standingOf("passedOne", "study")).toBe("aside")
    expect(standingOf("law", "study")).toBe("law")
  })
})

describe("an initiative petition's standing", () => {
  const petition = (standing: "approved" | "rejected" | "before") => ({
    standing,
    question: null,
    year: null
  })

  it("is law once the voters approved it, though its bill was placed on file", () => {
    expect(asPetition(petition("approved"), "hearing", "onFile")).toEqual({
      stage: "law",
      end: "approved"
    })
    expect(standingOf("law", "approved")).toBe("law")
    expect(statusWords("law", "approved", true)).toBe("billStatus:stage.law")
  })

  it("is with those set aside if they rejected it or never had it", () => {
    for (const end of ["rejected", "notOnBallot"] as const) {
      expect(standingOf("hearing", end)).toBe("aside")
      expect(statusWords("hearing", end, true)).toBe(`billStatus:stage.${end}`)
    }
    // Their vote is the last word, whatever a chamber did.
    expect(standingOf("passedOne", "rejected")).toBe("aside")
  })

  it("is in a group of its own until there is a result", () => {
    for (const end of ["toVoters", "noResult"] as const) {
      expect(standingOf("hearing", end)).toBe("petition")
      expect(statusWords("hearing", end, false)).toBe(`billStatus:stage.${end}`)
    }
  })

  it("is told like any bill while the Legislature has it", () => {
    expect(standingOf("hearing", "before")).toBe("waiting")
    expect(statusWords("hearing", "before", false)).toBe(
      "billStatus:waiting.heard"
    )
  })

  it("leaves every other bill as it was", () => {
    expect(asPetition(null, "hearing", "onFile")).toEqual({
      stage: "hearing",
      end: "onFile"
    })
    expect(standingOf("hearing", "onFile")).toBe("aside")
  })

  it("is the thread's end, before its bill's last line", () => {
    expect(
      endOf({
        end: "onFile",
        petition: petition("rejected")
      })
    ).toBe("rejected")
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
  it("is how every number was set aside, or none", () => {
    expect(endOf({ end: "study" })).toBe("study")
    expect(endOf({ end: null })).toBeNull()
  })
})
