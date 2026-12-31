import { ISSUES, IssueKey } from "../getStarted/issues"
import { compareHref, proposalHref } from "./address"
import { subIssuesOf } from "../../functions/src/shared"
import {
  hearingHref,
  IndexedHearing,
  issueHolds,
  issueHref,
  placeHearings
} from "./catalog"
import { issueOf } from "../getStarted/issues"

// The search server is not reached here.
jest.mock("typesense", () => ({ SearchClient: jest.fn() }))
jest.mock("../hearing/hearing", () => ({
  fetchHearingData: jest.fn(),
  fetchTranscriptionData: jest.fn()
}))

const hearing = (
  id: number,
  committeeCode: string | null,
  billIds: string[],
  over: Partial<IndexedHearing> = {}
): IndexedHearing => ({
  id,
  startsAt: id * 1000,
  committee: committeeCode ? `Committee ${committeeCode}` : null,
  committeeCode,
  label: `Hearing ${id}`,
  billIds,
  ...over
})

const issueIn = (catalog: ReturnType<typeof placeHearings>, key: string) =>
  catalog.topics.flatMap(t => t.issues).find(i => i.key === key)!

describe("issueHolds", () => {
  const housing = issueOf("housing")

  it("holds its own committee's hearings", () => {
    expect(issueHolds(housing, { id: 1, committeeCode: "J28" })).toBe(true)
    expect(issueHolds(housing, { id: 1, committeeCode: "J27" })).toBe(false)
    expect(issueHolds(housing, { id: 1, committeeCode: null })).toBe(false)
  })

  it("holds the hearings it lists from other committees", () => {
    expect(issueHolds(housing, { id: 5598, committeeCode: null })).toBe(true)
  })
})

describe("placeHearings", () => {
  const catalog = placeHearings(194, [
    hearing(30, "J28", ["H3", "H4"]),
    hearing(10, "J28", ["H1", "H2", "H3"]),
    hearing(20, "J28", []),
    // The hearing on a ballot question, of no issue's committee, that the
    // elections issue lists.
    hearing(5603, "J52B", ["H9"]),
    hearing(40, "J99", ["H7"]),
    hearing(50, null, ["H8"])
  ])

  it("lists an issue's hearings with bills, the earliest first", () => {
    const housing = issueIn(catalog, "housing")
    expect(housing.hearings.map(h => h.id)).toEqual([10, 30])
    expect(housing.hearings[0]).toEqual({
      id: 10,
      startsAt: 10000,
      committee: "Committee J28",
      committeeCode: "J28",
      label: "Hearing 10",
      billCount: 3
    })
    expect(housing.laterCount).toBeNull()
  })

  it("counts a bill heard twice once", () => {
    expect(issueIn(catalog, "housing").billCount).toBe(4)
    expect(catalog.billCount).toBe(7)
  })

  it("puts a hearing no issue's committee held under the issue that lists it", () => {
    expect(issueIn(catalog, "elections").hearings.map(h => h.id)).toEqual([
      5603
    ])
  })

  it("counts a topic's bills once, whichever of its issues heard them", () => {
    expect(catalog.topics.map(t => t.billCount)).toEqual([0, 0, 0, 1, 4, 0])
  })

  it("sets apart the hearings no issue holds", () => {
    expect(catalog.unplaced.map(h => h.id)).toEqual([40, 50])
    expect(catalog.hearingCount).toBe(5)
  })

  it("counts the parts of every issue, heard yet or not", () => {
    expect(catalog.partCount).toBe(
      ISSUES.flatMap(({ key }) => subIssuesOf(key)).length
    )
  })

  it("keeps every topic and issue, the topics in the home page's order", () => {
    expect(catalog.topics.map(t => t.key)).toEqual([
      "education",
      "health",
      "climate",
      "democracy",
      "housing",
      "work"
    ])
    expect(catalog.topics.flatMap(t => t.issues)).toHaveLength(27)
    expect(issueIn(catalog, "schools").hearings).toEqual([])
  })
})

describe("placeHearings with bills sorted by subject", () => {
  // The Revenue committee heard H9 and H10, and H9 is about housing. The
  // Housing committee heard S5, which is about older adults.
  const hearings = [
    hearing(10, "J28", ["H1", "S5"]),
    hearing(5366, "J26", ["H9", "H10"]),
    hearing(40, "J99", ["H7"]),
    hearing(41, "J99", ["H7", "H8"])
  ]
  const catalog = placeHearings(
    194,
    hearings,
    undefined,
    new Map<string, IssueKey[]>([
      ["H1", ["housing"]],
      ["H9", ["housing"]],
      ["S5", ["older-adults"]],
      ["H7", ["housing"]]
    ])
  )

  it("gives an issue the bills sorted there, whichever committee heard them", () => {
    const housing = issueIn(catalog, "housing")
    expect(housing.hearings.map(h => [h.id, h.billCount])).toEqual([
      [10, 2],
      [40, 1],
      [41, 1],
      [5366, 1]
    ])
    expect(housing.billCount).toBe(4)
    expect(issueIn(catalog, "older-adults").billCount).toBe(1)
  })

  it("leaves a hearing with its own committee's issue, all it heard included", () => {
    expect(issueIn(catalog, "taxes").billCount).toBe(2)
    // S5 is on older adults, and so has the hearing that took it up.
    expect(issueIn(catalog, "older-adults").hearings.map(h => h.id)).toEqual([
      10
    ])
  })

  it("sets apart only a hearing that heard something no issue has", () => {
    expect(catalog.unplaced.map(h => h.id)).toEqual([41])
  })
})

describe("placeHearings with the bills' histories", () => {
  const bill = (id: string, actions: string[]) => ({ id, title: id, actions })
  const hearings = [
    hearing(10, "J28", ["H1", "H2"]),
    hearing(30, "J27", ["H3", "H4"])
  ]
  const bills = new Map(
    [
      bill("H1", ["Accompanied a new draft, see H9"]),
      bill("H2", ["Accompanied a study order, see H8"]),
      // A transportation bill redrafted into a bill the housing hearing heard.
      bill("H3", ["Accompanied a new draft, see H2"]),
      bill("H4", []),
      bill("H9", ["New draft of H1", "New draft substituted, see H10"])
    ].map(b => [b.id, b])
  )
  const catalog = placeHearings(194, hearings, bills)

  it("counts the bill numbers an issue's bills moved to", () => {
    expect(issueIn(catalog, "housing").laterCount).toBe(2)
  })

  it("counts a number another issue heard for the issue it was not heard by", () => {
    expect(issueIn(catalog, "transportation").laterCount).toBe(1)
  })

  it("counts for the session only the numbers no hearing heard", () => {
    expect(catalog.laterCount).toBe(2)
    expect(issueIn(catalog, "schools").laterCount).toBe(0)
  })

  it("counts how far an issue's bills got", () => {
    expect(issueIn(catalog, "housing").progress).toEqual({
      heard: 2,
      reported: 1,
      passedOne: 0,
      passedBoth: 0,
      law: 0,
      study: 1
    })
    expect(catalog.progress).toMatchObject({ heard: 4, reported: 2 })
  })

  it("counts none where the histories could not be read", () => {
    const bare = placeHearings(194, hearings)
    expect(bare.laterCount).toBeNull()
    expect(issueIn(bare, "housing").laterCount).toBeNull()
    expect(bare.progress).toBeNull()
  })
})

describe("links", () => {
  it("puts a hearing's page under its issue", () => {
    expect(issueHref(194, "housing")).toBe("/issues/194/housing")
    expect(hearingHref(194, "housing", 10)).toBe("/issues/194/housing/10")
  })
})

describe("a proposal's address", () => {
  it("says nothing of the issue it is in", () => {
    expect(proposalHref(194, "S867")).toBe("/issues/194/proposals/S867")
    expect(compareHref(194, "S867", "S867", "S3141")).toBe(
      "/issues/194/proposals/S867/compare?from=S867&to=S3141"
    )
  })
})
