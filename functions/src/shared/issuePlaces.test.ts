import {
  issueValue,
  issueValues,
  issueValuesVersion,
  NO_ISSUE,
  readIssueValue,
  TOP_VALUES
} from "./issuePlaces"
import { issueOf, ISSUES } from "./issues"
import { SUB_ISSUES } from "./subIssues"

describe("issueValues", () => {
  it("gives a bill its topic, its issue and its part of the issue, by key", () => {
    expect(issueValues([{ issue: "housing", part: 5367 }])).toEqual([
      "housing",
      "housing/housing",
      "housing/housing/5367"
    ])
  })

  it("gives a bill with no part yet its topic and issue", () => {
    expect(issueValues([{ issue: "taxes", part: null }])).toEqual([
      "work",
      "work/taxes"
    ])
  })

  it("gives a bill under two issues each of them, and nothing twice", () => {
    expect(
      issueValues([
        { issue: "transportation", part: 5187 },
        { issue: "insurance", part: 5187 },
        { issue: "transportation", part: 5345 }
      ])
    ).toEqual([
      "housing",
      "housing/transportation",
      "housing/transportation/5187",
      "work",
      "work/insurance",
      "work/insurance/5187",
      "housing/transportation/5345"
    ])
  })

  it("tells a bill in no issue from one not looked at yet", () => {
    expect(issueValues([])).toEqual([NO_ISSUE])
    // Not on the list any more: the bill is still to be found.
    expect(issueValues([{ issue: "gone", part: 1 }])).toEqual([NO_ISSUE])
    expect(issueValues(undefined)).toBeUndefined()
  })

  it("gives every bill looked at one of the top values", () => {
    for (const { key } of ISSUES)
      expect(TOP_VALUES).toContain(issueValues([{ issue: key, part: 1 }])![0])
    expect(TOP_VALUES).toContain(issueValues([])![0])
    expect(TOP_VALUES).toHaveLength(7)
  })
})

describe("the values", () => {
  const values = [
    NO_ISSUE,
    ...new Set(ISSUES.map(({ topic }) => issueValue({ topic }))),
    ...ISSUES.map(({ topic, key }) => issueValue({ topic, issue: key })),
    ...SUB_ISSUES.flatMap(({ issue, from }) =>
      from.map(part => issueValue({ topic: issueOf(issue).topic, issue, part }))
    )
  ]

  it("stay apart as the search index compares them, without their marks", () => {
    // The index drops punctuation and splits at hyphens (bills/search.ts).
    const words = values.map(value =>
      value.replace(/-/g, " ").replace(/[^a-z0-9 ]/g, "")
    )
    expect(new Set(words).size).toBe(values.length)
  })

  it("are read back as what they stand for", () => {
    for (const value of values.filter(v => v !== NO_ISSUE))
      expect(issueValue(readIssueValue(value)!)).toBe(value)
    expect(readIssueValue("health/health-costs/5146")).toEqual({
      topic: "health",
      issue: "health-costs",
      part: 5146
    })
  })

  it("that name nothing of ours are read as nothing", () => {
    for (const value of [
      NO_ISSUE,
      "",
      "weather",
      "health/housing",
      "health/weather",
      "health/health-costs/x",
      "health/health-costs/1/2"
    ])
      expect(readIssueValue(value)).toBeNull()
  })

  it("have a version that changes with an issue's topic", () => {
    expect(issueValuesVersion).toContain("housing/transportation")
  })
})
