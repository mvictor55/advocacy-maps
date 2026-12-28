import { OTHER_PART, subIssuesOf } from "functions/src/shared"
import { Choice, chosenUnder, Found, issueTree, press } from "./issueTree"

const found = (value: string, count: number, isRefined = false): Found => ({
  value,
  count,
  isRefined
})

/** The choices as values with their counts, indented by level. */
const listed = (choices: Choice[], indent = ""): string[] =>
  choices.flatMap(c => [
    `${indent}${c.value} ${c.count}${c.chosen ? " chosen" : ""}`,
    ...listed(c.under, `${indent}  `)
  ])

describe("issueTree", () => {
  it("lists topics, their issues, and each issue's parts, most bills first", () => {
    const { topics, none } = issueTree([
      found("work", 9),
      found("work/insurance", 9),
      found("work/insurance/5187", 4),
      found("housing", 30),
      found("housing/housing", 26),
      found("housing/transportation", 4),
      found("housing/transportation/5187", 4),
      found("housing/housing/9002", 6),
      found("housing/housing/9001", 20),
      found("housing/housing/9000", 6),
      found("none", 12)
    ])
    expect(listed(topics)).toEqual([
      "housing 30",
      "  housing/housing 26",
      "    housing/housing/9001 20",
      "    housing/housing/9000 6",
      "    housing/housing/9002 6",
      "  housing/transportation 4",
      "    housing/transportation/5187 4",
      "work 9",
      "  work/insurance 9",
      "    work/insurance/5187 4"
    ])
    expect(none).toEqual({ count: 12, chosen: false })
  })

  it("lists the parts of an issue sorted by subject in its own order, Other last", () => {
    const parts = [
      ...subIssuesOf("housing").map(s => s.id),
      OTHER_PART,
      // A hearing, from a session that went by them.
      9001
    ]
    const { topics } = issueTree([
      found("housing", 40),
      found("housing/housing", 40),
      // The last has the most bills, and so on up.
      ...parts
        .map((part, i) => found(`housing/housing/${part}`, i + 1))
        .reverse()
    ])
    expect(topics[0].under[0].under.map(c => c.names.part)).toEqual(parts)
  })

  it("lists only what the bills found are under, and what is chosen", () => {
    // Chosen, and now with no bills: the index gives the part alone.
    const { topics, none } = issueTree([
      found("health/health-costs/5146", 0, true),
      found("gone/nowhere", 3)
    ])
    expect(listed(topics)).toEqual([
      "health 0",
      "  health/health-costs 0",
      "    health/health-costs/5146 0 chosen"
    ])
    expect(topics.map(chosenUnder)).toEqual([true])
    expect(chosenUnder(topics[0].under[0].under[0])).toBe(false)
    expect(none).toBeNull()
  })
})

describe("press", () => {
  it("adds a choice, and takes it off again", () => {
    expect(press(["work/taxes"], "none")).toEqual(["work/taxes", "none"])
    expect(press(["work/taxes", "none"], "work/taxes")).toEqual(["none"])
  })

  it("narrows a topic to an issue of it, and widens it again", () => {
    expect(press(["housing", "work"], "housing/housing")).toEqual([
      "work",
      "housing/housing"
    ])
    expect(
      press(["housing/housing/9001", "housing/arts", "work"], "housing")
    ).toEqual(["work", "housing"])
  })

  it("does not take one issue for another whose name it starts", () => {
    expect(press(["housing/housing/900"], "housing/housing/9001")).toEqual([
      "housing/housing/900",
      "housing/housing/9001"
    ])
  })
})
