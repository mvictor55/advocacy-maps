import {
  isFilled,
  priorityFields,
  readOwnWords,
  readPriorities
} from "./priorities"

describe("readPriorities", () => {
  it("reads the filled slots in order", () => {
    expect(
      readPriorities({
        priorityOneIcon: "housing",
        priorityOneName: "Lower rents",
        priorityOneText: "Build more homes near transit.",
        priorityTwoIcon: "education",
        priorityTwoText: "Fund school buildings."
      })
    ).toEqual([
      {
        icon: "housing",
        name: "Lower rents",
        text: "Build more homes near transit."
      },
      { icon: "education", name: "", text: "Fund school buildings." }
    ])
  })

  it("reads an issue closed since as the one that took it in", () => {
    const saved = (issue: string) =>
      readPriorities({ priorityOneIssue: issue, priorityOneText: "Text" })[0]
        .issue
    expect(saved("emergencies")).toBe("public-safety")
    expect(saved("housing")).toBe("housing")
  })

  it("reads up to five", () => {
    const profile: Record<string, string> = {}
    for (const slot of ["One", "Two", "Three", "Four", "Five"]) {
      profile[`priority${slot}Text`] = `Text ${slot}`
    }
    expect(readPriorities(profile).map(p => p.text)).toEqual([
      "Text One",
      "Text Two",
      "Text Three",
      "Text Four",
      "Text Five"
    ])
  })

  it("skips a slot that has only an icon, and closes the gap", () => {
    expect(
      readPriorities({
        priorityOneIcon: "commerce",
        priorityThreeIcon: "energy",
        priorityThreeText: "Cut the cost of heating."
      })
    ).toEqual([{ icon: "energy", name: "", text: "Cut the cost of heating." }])
  })

  it("treats the old form's stand-in text as empty", () => {
    expect(
      readPriorities({
        priorityOneIcon: "commerce",
        priorityOneText: "Add your own words"
      })
    ).toEqual([])
    expect(readOwnWords({ inTheirOwnWords: "Add your own words" })).toBe("")
  })

  it("returns nothing for a missing profile", () => {
    expect(readPriorities(undefined)).toEqual([])
    expect(readOwnWords(undefined)).toBe("")
  })
})

describe("priorityFields", () => {
  const CLEARED = Symbol("cleared")

  it("moves filled priorities to the first slots and clears the rest", () => {
    const fields = priorityFields(
      "  I work for the district.  ",
      [
        { icon: "", name: "", text: "" },
        { icon: "housing", name: " Lower rents ", text: " Build homes. " },
        { icon: "energy", name: "", text: "Cut heating costs." }
      ],
      CLEARED
    )

    expect(fields.inTheirOwnWords).toBe("I work for the district.")
    expect(fields.priorityOneIcon).toBe("housing")
    expect(fields.priorityOneName).toBe("Lower rents")
    expect(fields.priorityOneText).toBe("Build homes.")
    expect(fields.priorityTwoIcon).toBe("energy")
    expect(fields.priorityTwoName).toBe(CLEARED)
    expect(fields.priorityTwoText).toBe("Cut heating costs.")
    for (const slot of ["Three", "Four", "Five"]) {
      expect(fields[`priority${slot}Icon`]).toBe(CLEARED)
      expect(fields[`priority${slot}Name`]).toBe(CLEARED)
      expect(fields[`priority${slot}Text`]).toBe(CLEARED)
    }
  })

  it("clears an empty statement", () => {
    expect(priorityFields("   ", [], CLEARED).inTheirOwnWords).toBe(CLEARED)
  })

  it("keeps five at most", () => {
    const six = Array.from({ length: 6 }, (_, i) => ({
      icon: "",
      name: `Name ${i + 1}`,
      text: `Text ${i + 1}`
    }))
    const fields = priorityFields("", six, CLEARED)
    expect(fields.priorityFiveName).toBe("Name 5")
    expect(Object.values(fields)).not.toContain("Name 6")
  })

  it("stores an issue beside the topic tag and reads it back", () => {
    const priorities = [
      { icon: "housing", issue: "housing", name: "", text: "Build homes." },
      { icon: "", issue: "schools", name: "Our schools", text: "Fund them." },
      { icon: "energy", name: "", text: "Cut heating costs." }
    ]
    const fields = priorityFields("", priorities, undefined)
    expect(fields.priorityOneIcon).toBe("housing")
    expect(fields.priorityOneIssue).toBe("housing")
    expect(fields.priorityTwoIssue).toBe("schools")
    expect(fields.priorityThreeIssue).toBeUndefined()
    expect(readPriorities(fields)).toEqual(priorities)
  })

  it("round-trips through readPriorities", () => {
    const priorities = [
      { icon: "housing", name: "Lower rents", text: "Build homes." },
      { icon: "", name: "Ferry service", text: "Run it year-round." }
    ]
    expect(readPriorities(priorityFields("", priorities, undefined))).toEqual(
      priorities
    )
  })
})

describe("isFilled", () => {
  it("needs a name or text, not just an icon", () => {
    expect(isFilled({ icon: "housing", name: "", text: "" })).toBe(false)
    expect(isFilled({ icon: "", name: "Housing", text: "" })).toBe(true)
    expect(isFilled({ icon: "", name: " ", text: "Build homes." })).toBe(true)
    expect(isFilled(undefined)).toBe(false)
  })
})
