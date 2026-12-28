import { findIssue } from "./issues"

const mockFlags = { issueNeeds: true }
jest.mock("../featureFlags", () => ({ flags: () => mockFlags }))

const hearingsOf = (id: string) =>
  findIssue(194, id)?.subIssues.flatMap(s =>
    "hearingId" in s ? [s.hearingId] : []
  )

describe("findIssue", () => {
  afterEach(() => (mockFlags.issueNeeds = true))

  it("opens Community Health with the needs, and gives its hearings a page of their own", () => {
    expect(findIssue(194, "community-health")?.needs).toBeDefined()
    expect(hearingsOf("community-health")).toEqual([])
    expect(hearingsOf("access-to-care")).toEqual([
      "hearing-5162",
      "hearing-5267"
    ])
  })

  it("keeps Community Health as it was where the needs are off", () => {
    mockFlags.issueNeeds = false
    expect(findIssue(194, "community-health")?.needs).toBeUndefined()
    expect(hearingsOf("community-health")).toEqual([
      "hearing-5162",
      "hearing-5267"
    ])
    expect(findIssue(194, "access-to-care")).toBeUndefined()
  })
})
