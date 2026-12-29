import {
  issueValue,
  issueValues,
  issueValuesVersion,
  NO_ISSUE,
  readIssueValue,
  TOP_VALUES
} from "./issuePlaces"
import { CLOSED_ISSUES, isIssue, issueOf, ISSUES, MOVED_PARTS } from "./issues"
import { SUB_ISSUES, subIssueOf } from "./subIssues"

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

describe("a place saved before the issues changed", () => {
  it("is under the issue that took in the one closed", () => {
    expect(
      issueValues([
        { issue: "emergencies", part: 5383 },
        { issue: "small-business", part: null }
      ])
    ).toEqual([
      "democracy",
      "democracy/public-safety",
      "democracy/public-safety/5383",
      "work",
      "work/economy"
    ])
    expect(issueValue(readIssueValue("work/small-business/5284")!)).toBe(
      "work/economy/5284"
    )
    expect(issueValue(readIssueValue("democracy/emergencies")!)).toBe(
      "democracy/public-safety"
    )
  })

  it("follows a part that was moved, and leaves the rest of its issue", () => {
    expect(issueValues([{ issue: "insurance", part: 5402 }])).toEqual([
      "health",
      "health/health-costs",
      "health/health-costs/5402"
    ])
    expect(issueValue(readIssueValue("work/insurance/5402")!)).toBe(
      "health/health-costs/5402"
    )
    for (const value of ["work/insurance", "work/insurance/5372"])
      expect(issueValue(readIssueValue(value)!)).toBe(value)
  })

  it("names only issues and parts that are somewhere else now", () => {
    for (const [key, now] of Object.entries(CLOSED_ISSUES)) {
      expect(isIssue(key)).toBe(false)
      expect(isIssue(now)).toBe(true)
    }
    for (const [part, was] of Object.entries(MOVED_PARTS)) {
      expect(isIssue(was)).toBe(true)
      expect(subIssueOf(Number(part))!.issue).not.toBe(was)
    }
  })
})

describe("the values", () => {
  const values = [
    NO_ISSUE,
    ...new Set(ISSUES.map(({ topic }) => issueValue({ topic }))),
    ...ISSUES.map(({ topic, key }) => issueValue({ topic, issue: key })),
    ...SUB_ISSUES.map(({ issue, id }) =>
      issueValue({ topic: issueOf(issue).topic, issue, part: id })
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
