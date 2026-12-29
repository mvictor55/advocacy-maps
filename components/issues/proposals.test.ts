import type { BallotRecord } from "../../functions/src/shared"
import type { IndexedHearing } from "./catalog"
import {
  countStandings,
  isLocal,
  listProposals,
  matchedAs,
  matches,
  standingOfProposal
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
  over: {
    lastDate?: string
    testimony?: number
    cosigns?: number
    city?: string
  } = {}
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
      { testimony: 2, cosigns: 5 }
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
    { now: 3000 }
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
      testimony: 3,
      cosigns: 5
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
    const [p] = listProposals([at(1, 5000, ["H4"])], bills, { now: 3000 })
    expect(p.stage).toBe("filed")
  })

  describe("with bills no hearing here heard", () => {
    const waiting = [
      record("H200", "An Act about otters", [
        ["House", "Referred to the committee on Ponds"]
      ]),
      // Its Senate companion, and a companion of one that was heard.
      record("S200", "An Act about otters", [
        ["Senate", "Referred to the committee on Ponds"]
      ]),
      record("S4", "An Act about herons", [
        ["Senate", "Referred to the committee on Ponds"]
      ]),
      record("H201", "An Act about newts", [
        ["Joint", "Hearing scheduled for 01/02/2026 from 01:00 PM in A-1"]
      ])
    ]
    const all = listProposals(
      [at(1, 1000, ["H4"])],
      new Map([...bills, ...waiting.map(b => [b.id, b] as const)]),
      {
        now: Date.parse("2026-06-01"),
        inCommittee: ["H4", ...waiting.map(b => b.id)]
      }
    )

    it("lists them after what was heard, with no hearing of their own", () => {
      expect(all.map(p => [p.billId, p.hearingId, p.stage, p.numbers])).toEqual(
        expect.arrayContaining([
          ["H4", 1, "hearing", ["H4", "S4"]],
          ["H201", null, "hearing", ["H201"]]
        ])
      )
      expect(all).toHaveLength(3)
    })

    it("joins companions, and says no hearing was held", () => {
      const otters = all.find(p => p.title === "An Act about otters")!
      expect(otters).toMatchObject({
        hearingId: null,
        hearings: [],
        stage: "filed",
        heardCount: 2
      })
      expect([...otters.numbers].sort()).toEqual(["H200", "S200"])
    })
  })

  it("counts the proposals at each standing", () => {
    expect(countStandings(list())).toEqual({
      law: 1,
      passed: 1,
      advanced: 0,
      waiting: 2,
      petition: 0,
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

  it("finds a proposal by a word that means the same", () => {
    const tenants = {
      ...ponds(),
      title: "An Act to protect tenants",
      heardAs: [{ id: "H5", title: "An Act about firearms in ponds" }]
    }
    expect(matches(tenants, "renters")).toBe(true)
    expect(matches(tenants, "protect renters")).toBe(true)
    expect(matches(tenants, "landlords")).toBe(false)
    expect(matches(tenants, "guns")).toBe(true)
    expect(matchedAs(tenants, "guns")).toEqual(tenants.heardAs[0])
    expect(matchedAs(tenants, "renters")).toBeNull()
  })

  it("passes over small words, unless nothing else is typed yet", () => {
    expect(matches(ponds(), "the pond")).toBe(true)
    expect(matches(ponds(), "safety of a pond")).toBe(true)
    // On the way to "theft": nothing here starts with "the".
    expect(matches(ponds(), "the")).toBe(false)
    expect(matches(ponds(), "a")).toBe(true)
    expect(matchedAs(ponds(), "the")).toBeNull()
  })
})

describe("initiative petitions in a list", () => {
  const REFERRED =
    "Referred to the Special Joint Committee on Initiative Petitions"
  const now = Date.UTC(2026, 11, 28)
  const petition = (
    id: string,
    lines: [string, string][] = [],
    ballotStatus?: BallotRecord["ballotStatus"]
  ) => ({
    ...record(id, `A Law about ${id}`, [
      ["House", REFERRED],
      ["House", "Placed on file"],
      ...lines
    ]),
    ballot: ballotStatus && {
      id,
      electionYear: 2026,
      ballotStatus,
      ballotQuestionNumber: null
    }
  })
  const petitions = [
    petition("H51", [
      [
        "Joint",
        "Approved by people at state election, Chapter 282 of the Acts of 2026"
      ]
    ]),
    petition("H52", [], "accepted"),
    petition("H53", [], "rejected"),
    petition("H54", [], "failedToAppear"),
    // Its election is over and its record was never brought up to date.
    petition("H55", [], "expectedOnBallot"),
    petition("H56"),
    // Not a petition: placed on file still sets a bill aside.
    record("H57", "An Act about ponds", [
      ["House", "Referred to the committee on Ponds"],
      ["House", "Placed on file"]
    ])
  ]
  const listed = listProposals(
    [
      at(
        1,
        Date.UTC(2026, 2, 16),
        petitions.map(b => b.id)
      )
    ],
    new Map(petitions.map(b => [b.id, b])),
    { now }
  )

  it("tells each by how the vote came out", () => {
    expect(
      Object.fromEntries(listed.map(p => [p.id, standingOfProposal(p)]))
    ).toEqual({
      H51: "law",
      H52: "law",
      H53: "aside",
      H54: "aside",
      H55: "petition",
      H56: "petition",
      H57: "aside"
    })
    expect(listed.find(p => p.id === "H57")?.end).toBe("onFile")
  })

  it("counts none without a result as law, dead or waiting on a committee", () => {
    expect(countStandings(listed)).toEqual({
      law: 2,
      passed: 0,
      advanced: 0,
      waiting: 0,
      petition: 2,
      aside: 3
    })
  })
})

describe("a bill number two listings share", () => {
  it("makes them one, where only the new draft names both bills", () => {
    // S1611 and S1612 in 2026: neither one's record says it was redrafted.
    const all = [
      record("S1", "An Act on burials", [["Senate", "Referred"]]),
      record("S2", "An Act on cremation", [["Senate", "Referred"]]),
      record("S9", "An Act on burials", [
        ["Senate", "New draft of S1 and S2"],
        ["Senate", "Bill reported favorably by committee"]
      ])
    ]
    const listed = listProposals(
      [at(1, 1000, ["S1", "S2"])],
      new Map(all.map(b => [b.id, b])),
      { now: 3000, inCommittee: ["S9"] }
    )
    expect(listed).toHaveLength(1)
    expect(listed[0]).toMatchObject({ id: "S1", billId: "S9", heardCount: 2 })
    expect([...listed[0].numbers].sort()).toEqual(["S1", "S2", "S9"])
  })

  it("makes them one, where two hearings' bills went into one draft", () => {
    // Its Senate companion got further than the draft the other is in.
    const all = [
      record("H1", "An Act on data", [["House", "Accompanied a new draft, see H9"]]), // prettier-ignore
      record("S1", "An Act on data", [
        ["Senate", "Bill reported favorably by committee"],
        ["Senate", "Passed to be engrossed"]
      ]),
      record("H2", "An Act on privacy", [["House", "Accompanied a new draft, see H9"]]), // prettier-ignore
      record("H9", "An Act on privacy", [
        ["House", "New draft of H1 and H2"],
        ["House", "Bill reported favorably by committee"]
      ])
    ]
    const listed = listProposals(
      [at(1, 1000, ["H2"]), at(2, 500, ["S1", "H1"])],
      new Map(all.map(b => [b.id, b])),
      { now: 3000 }
    )
    expect(listed).toHaveLength(1)
    expect(listed[0].hearings).toEqual([2, 1])
    expect(listed[0].id).toBe("S1")
    expect([...listed[0].numbers].sort()).toEqual(["H1", "H2", "H9", "S1"])
  })
})
