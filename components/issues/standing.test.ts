import {
  asPetition,
  endIn,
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

  it("reads a bill placed on file as set aside, as the bill's page does", () => {
    expect(endIn("Placed on file")).toBe("onFile")
    expect(standingOf("hearing", endIn("Placed on file"))).toBe("aside")
    expect(statusWords("hearing", "onFile", false)).toBe(
      "billStatus:stage.onFile"
    )
    // Only as the latest action, and not of something else placed on file.
    expect(endIn("Report placed on file")).toBeNull()
    // A vote counts for more: what a chamber passed is not set aside.
    expect(standingOf("passedOne", "onFile")).toBe("passed")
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
    const onFile = { outcome: null, latestAction: { action: "Placed on file" } }
    expect(
      endOf({
        carriedBy: onFile,
        heard: [onFile],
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

  it("reads a bill placed on file from its latest action", () => {
    const onFile = { outcome: null, latestAction: { action: "Placed on file" } }
    expect(endOf({ carriedBy: onFile, heard: [bill(null)] })).toBe("onFile")
    expect(endOf({ carriedBy: bill(null), heard: [onFile, onFile] })).toBe(
      "onFile"
    )
    expect(endOf({ carriedBy: bill("advanced"), heard: [onFile] })).toBe(
      "onFile"
    )
    expect(
      endOf({ carriedBy: bill("advanced"), heard: [onFile, bill(null)] })
    ).toBeNull()
  })
})
