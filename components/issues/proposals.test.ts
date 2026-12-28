import type { IndexedHearing } from "./catalog"
import {
  countStandings,
  isLocal,
  listProposals,
  matchedAs,
  matches
} from "./proposals"

const at = (
  id: number,
  startsAt: number,
  billIds: string[]
): IndexedHearing => ({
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
  over: { lastDate?: string; testimony?: number; city?: string } = {}
) => ({
  id,
  title,
  actions: lines.map(([, action]) => action),
  branches: lines.map(([branch]) => branch),
  lastDate: "2026-01-01T00:00:00",
  ...over
})

const bills = new Map(
  [
    // Heard at the first hearing, redrafted, and the redraft passed both.
    record(
      "H1",
      "An Act about ponds",
      [["House", "Accompanied a new draft, see H90"]],
      { testimony: 2 }
    ),
    record(
      "H90",
      "An Act relative to pond safety",
      [
        ["House", "New draft of H1 and H5"],
        ["House", "Passed to be engrossed"],
        ["Senate", "Passed to be engrossed"]
      ],
      { lastDate: "2026-03-01T00:00:00", testimony: 1 }
    ),
    // Heard at the second hearing, and folded into the same redraft.
    record("H5", "An Act about pond fences", [
      ["House", "Accompanied a new draft, see H90"]
    ]),
    // Signed, and about one town.
    record(
      "S7",
      "An Act relative to the Millbrook docks",
      [
        ["Senate", "Passed to be engrossed"],
        ["House", "Passed to be engrossed"],
        ["Executive", "Signed by the Governor, Chapter 9 of the Acts of 2026"]
      ],
      { city: "Millbrook" }
    ),
    // Reported by one committee, then sent to study by another.
    record("H3", "An Act to protect reeds", [
      ["House", "Bill reported favorably by committee"],
      ["House", "Accompanied a study order, see H70"]
    ]),
    record("H4", "An Act about herons", [["House", "Hearing scheduled"]])
  ].map(bill => [bill.id, bill])
)

const list = () =>
  listProposals(
    [at(2, 2000, ["H5", "S7"]), at(1, 1000, ["H1", "H3", "H4", "H99"])],
    bills,
    3000
  )

describe("listProposals", () => {
  it("lists each proposal once, under its earliest hearing, by where it stands", () => {
    expect(list().map(p => [p.billId, p.hearingId, p.stage, p.end])).toEqual([
      ["S7", 2, "law", null],
      ["H90", 1, "passedBoth", null],
      ["H4", 1, "hearing", null],
      ["H99", 1, "hearing", null],
      ["H3", 1, "reported", "study"]
    ])
  })

  it("gathers what a proposal drew on, from every hearing that heard it", () => {
    expect(list().find(p => p.billId === "H90")).toEqual({
      id: "H1",
      hearingId: 1,
      billId: "H90",
      title: "An Act relative to pond safety",
      heardAs: [
        { id: "H1", title: "An Act about ponds" },
        { id: "H5", title: "An Act about pond fences" }
      ],
      numbers: ["H1", "H90", "H5"],
      heardCount: 2,
      hearings: [1, 2],
      stage: "passedBoth",
      end: null,
      local: false,
      last: "2026-03-01T00:00:00",
      testimony: 3
    })
  })

  it("keeps a bill MAPLE has no copy of, by its number", () => {
    expect(list().find(p => p.billId === "H99")).toMatchObject({
      title: "",
      heardAs: [],
      numbers: ["H99"]
    })
  })

  it("does not say a hearing still to come was held", () => {
    const [p] = listProposals([at(1, 5000, ["H4"])], bills, 3000)
    expect(p.stage).toBe("filed")
  })

  it("counts the proposals at each standing", () => {
    expect(countStandings(list())).toEqual({
      law: 1,
      passed: 1,
      advanced: 0,
      waiting: 2,
      aside: 1
    })
  })
})

describe("isLocal", () => {
  it("takes the Legislature's word for which bills are a city's or town's", () => {
    expect(isLocal({ title: "An Act about docks", city: "Millbrook" })).toBe(
      true
    )
  })

  it("reads a title that names a city, town or county", () => {
    for (const title of [
      "An Act establishing the town of Millbrook Land Bank",
      "An Act relative to parking in the city known as the town of Millbrook",
      "An Act relative to the sheriff of Plymouth county"
    ])
      expect([title, isLocal({ title })]).toEqual([title, true])
  })

  it("leaves a bill about cities and towns in general statewide", () => {
    for (const title of [
      "An Act enabling cities and towns to stabilize rents and protect tenants",
      "An Act relative to the cities and towns of the Commonwealth"
    ])
      expect([title, isLocal({ title })]).toEqual([title, false])
  })
})

describe("matches", () => {
  const ponds = () => list().find(p => p.billId === "H90")!

  it("finds a proposal by its name, the names it was heard under, or a number", () => {
    expect(matches(ponds(), "pond saf")).toBe(true)
    expect(matches(ponds(), "FENCES")).toBe(true)
    expect(matches(ponds(), "h.5")).toBe(true)
    expect(matches(ponds(), "H 90")).toBe(true)
    expect(matches(ponds(), "")).toBe(true)
  })

  it("looks for every word, each from its start", () => {
    expect(matches(ponds(), "pond docks")).toBe(false)
    expect(matches(ponds(), "ond")).toBe(false)
  })

  it("says which bill it took in, where that is what matched", () => {
    expect(matchedAs(ponds(), "fences")).toEqual({
      id: "H5",
      title: "An Act about pond fences"
    })
    expect(matchedAs(ponds(), "safety")).toBeNull()
    expect(matchedAs(ponds(), "")).toBeNull()
  })
})
