import {
  hearingHref,
  IndexedHearing,
  issueHolds,
  issueHref,
  movedThreads,
  placeHearings,
  sentToStudy,
  threadHref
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
    expect(issueHolds(housing, { id: 5366, committeeCode: "J26" })).toBe(true)
  })
})

describe("placeHearings", () => {
  const catalog = placeHearings(194, [
    hearing(30, "J28", ["H3", "H4"]),
    hearing(10, "J28", ["H1", "H2", "H3"]),
    hearing(20, "J28", []),
    // The Revenue committee's hearing that the housing issue lists.
    hearing(5366, "J26", ["H9"]),
    hearing(40, "J99", ["H7"]),
    hearing(50, null, ["H8"])
  ])

  it("lists an issue's hearings with bills, the earliest first", () => {
    const housing = issueIn(catalog, "housing")
    expect(housing.hearings.map(h => h.id)).toEqual([10, 30, 5366])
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
    expect(issueIn(catalog, "housing").billCount).toBe(5)
    expect(catalog.billCount).toBe(7)
  })

  it("puts a hearing an issue lists under its own committee's issue too", () => {
    expect(issueIn(catalog, "taxes").hearings.map(h => h.id)).toEqual([5366])
  })

  it("counts a topic's bills once, whichever of its issues heard them", () => {
    expect(catalog.topics.map(t => t.billCount)).toEqual([5, 0, 0, 0, 0, 1])
  })

  it("sets apart the hearings no issue holds", () => {
    expect(catalog.unplaced.map(h => h.id)).toEqual([40, 50])
    expect(catalog.hearingCount).toBe(5)
  })

  it("counts as sub-issues only the hearings an issue holds, each once", () => {
    expect(catalog.subIssueCount).toBe(3)
    const listings = catalog.topics
      .flatMap(t => t.issues)
      .reduce((n, issue) => n + issue.hearings.length, 0)
    expect(listings).toBeGreaterThan(catalog.subIssueCount)
  })

  it("keeps every topic and issue, in the tour's order", () => {
    expect(catalog.topics.map(t => t.key)).toEqual([
      "housing",
      "health",
      "education",
      "climate",
      "democracy",
      "work"
    ])
    expect(catalog.topics.flatMap(t => t.issues)).toHaveLength(29)
    expect(issueIn(catalog, "schools").hearings).toEqual([])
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

describe("movedThreads", () => {
  const at = (id: number, startsAt: number, billIds: string[]) => ({
    id,
    startsAt,
    committee: "Joint Committee on Ponds",
    committeeCode: "J21",
    label: "Ponds",
    billIds
  })
  const record = (
    id: string,
    title: string,
    lines: [string, string][],
    lastDate = "2026-01-01T00:00:00"
  ) => ({
    id,
    title,
    actions: lines.map(([, action]) => action),
    branches: lines.map(([branch]) => branch),
    lastDate
  })
  const bills = new Map(
    [
      // Heard at the first hearing, redrafted, and the redraft passed both.
      record("H1", "An Act about ponds", [
        ["House", "Accompanied a new draft, see H90"]
      ]),
      record(
        "H90",
        "An Act about pond safety",
        [
          ["House", "New draft of H1 and H5"],
          ["House", "Passed to be engrossed"],
          ["Senate", "Passed to be engrossed"]
        ],
        "2026-03-01T00:00:00"
      ),
      // Heard at the second hearing, and folded into the same redraft.
      record("H5", "An Act about pond fences", [
        ["House", "Accompanied a new draft, see H90"]
      ]),
      // Heard and signed, under its own number.
      record(
        "S7",
        "An Act about docks",
        [
          ["Senate", "Passed to be engrossed"],
          ["House", "Passed to be engrossed"],
          ["Executive", "Signed by the Governor, Chapter 9 of the Acts of 2026"]
        ],
        "2026-02-01T00:00:00"
      ),
      // Heard and reported, no further.
      record("H3", "An Act about reeds", [
        ["House", "Bill reported favorably by committee"]
      ])
    ].map(bill => [bill.id, bill])
  )

  it("lists what passed a chamber, the furthest along first, each bill once", () => {
    const moved = movedThreads(
      [at(2, 2000, ["H5", "S7"]), at(1, 1000, ["H1", "H3"])],
      bills
    )
    expect(moved).toEqual([
      {
        hearingId: 2,
        id: "S7",
        billId: "S7",
        title: "An Act about docks",
        stage: "law",
        hearings: 1
      },
      {
        // Under the earlier of the two hearings that heard a bill it took in.
        hearingId: 1,
        id: "H1",
        billId: "H90",
        title: "An Act about pond safety",
        stage: "passedBoth",
        hearings: 2
      }
    ])
  })
})

describe("threadHref", () => {
  it("puts a thread under its hearing, by its first bill heard", () => {
    expect(threadHref(194, "health-costs", 5162, "S867")).toBe(
      "/issues/194/health-costs/5162/S867"
    )
  })
})

describe("sentToStudy", () => {
  const at = (id: number, startsAt: number, billIds: string[]) => ({
    id,
    startsAt,
    committee: "Joint Committee on Ponds",
    committeeCode: "J21",
    label: "Ponds",
    billIds
  })
  const record = (id: string, actions: string[]) => ({
    id,
    title: `An Act about ${id}`,
    actions
  })
  const bills = new Map(
    [
      record("H1", ["Accompanied a study order, see H70"]),
      record("S2", ["Accompanied a study order, see H70"]),
      // Sent to study twice: listed under the later order.
      record("H3", [
        "Accompanied a study order, see H70",
        "Accompanied a study order, see S80"
      ]),
      record("H4", ["Bill reported favorably by committee"])
    ].map(bill => [bill.id, bill])
  )

  it("lists each bill under its study order, with the hearing it was first heard at", () => {
    const sent = sentToStudy(
      [at(2, 2000, ["S2", "H1", "H3", "H4"]), at(1, 1000, ["H1", "H9"])],
      bills
    )
    expect(Object.fromEntries(sent)).toEqual({
      H70: [
        { id: "H1", title: "An Act about H1", hearingId: 1 },
        { id: "S2", title: "An Act about S2", hearingId: 2 }
      ],
      S80: [{ id: "H3", title: "An Act about H3", hearingId: 2 }]
    })
  })
})
