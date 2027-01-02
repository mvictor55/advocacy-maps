import type { BallotRecord } from "../../functions/src/shared"
import type { IndexedHearing } from "./catalog"
import {
  countStandings,
  hasStanding,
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
    /** The bills with its text, itself among them. */
    proposal?: string[]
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
  it("lists each idea once, at its newest version, by where it stands", () => {
    expect(list().map(p => [p.billId, p.hearingId, p.stage, p.end])).toEqual([
      ["S7", 2, "law", null],
      ["H90", 1, "passedBoth", null],
      ["H4", 1, "hearing", null],
      ["H99", 1, "hearing", null],
      ["H3", 1, "reported", "study"]
    ])
  })

  it("folds under a new draft the bills it was written from", () => {
    const earlier = (id: string, title: string, testimony: number) => ({
      id,
      title,
      numbers: [id],
      testimony
    })
    expect(list().find(p => p.billId === "H90")).toEqual({
      id: "H90",
      hearingId: 1,
      billId: "H90",
      title: "An Act relative to pond safety",
      numbers: ["H90"],
      bills: [{ id: "H90", stage: "passedBoth", end: null, went: [] }],
      joined: { replaced: 2, attached: 0 },
      earlier: [
        earlier("H1", "An Act about ponds", 2),
        earlier("H5", "An Act about pond fences", 0)
      ],
      hearings: [1, 2],
      stage: "passedBoth",
      end: null,
      local: false,
      last: "2026-03-01T00:00:00",
      testimony: 1,
      cosigns: 0
    })
  })

  it("keeps a bill MAPLE has no copy of, by its number", () => {
    expect(list().find(p => p.billId === "H99")).toMatchObject({
      title: "",
      earlier: [],
      numbers: ["H99"]
    })
  })

  it("does not say a hearing still to come was held", () => {
    const [p] = listProposals([at(1, 5000, ["H4"])], bills, { now: 3000 })
    expect(p.stage).toBe("filed")
  })

  describe("with bills no hearing here heard", () => {
    const waiting = [
      record(
        "H200",
        "An Act about otters",
        [["House", "Referred to the committee on Ponds"]],
        { proposal: ["H200", "S200"] }
      ),
      // One with its text, and one with the text of one that was heard.
      record(
        "S200",
        "An Act protecting otters",
        [["Senate", "Referred to the committee on Ponds"]],
        { proposal: ["H200", "S200"] }
      ),
      record(
        "S4",
        "An Act protecting herons",
        [["Senate", "Referred to the committee on Ponds"]],
        { proposal: ["H4", "S4"] }
      ),
      record("H201", "An Act about newts", [
        ["Joint", "Hearing scheduled for 01/02/2026 from 01:00 PM in A-1"]
      ])
    ]
    const all = listProposals(
      [at(1, 1000, ["H4"])],
      new Map([
        ...bills,
        ["H4", { ...bills.get("H4")!, proposal: ["H4", "S4"] }],
        ...waiting.map(b => [b.id, b] as const)
      ]),
      {
        now: Date.parse("2026-06-01"),
        others: ["H4", ...waiting.map(b => b.id)]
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

    it("lists bills with one text as one, and says no hearing was held", () => {
      expect(all.find(p => p.id === "H200")).toMatchObject({
        hearingId: null,
        hearings: [],
        stage: "filed",
        numbers: ["H200", "S200"]
      })
    })
  })

  it("counts the bills at each standing", () => {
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

describe("a proposal whose bills fared differently", () => {
  const both = { proposal: ["H1744", "S1196"] }
  const pair = [
    record("H1744", "An Act to protect otters", [["House", "Accompanied a study order, see H5281"]], both), // prettier-ignore
    record("S1196", "An Act to protect otters", [["Senate", "Bill reported favorably by committee"]], both) // prettier-ignore
  ]
  const [listed] = listProposals(
    [at(1, 1000, ["H1744", "S1196"])],
    new Map(pair.map(b => [b.id, b])),
    { now: 3000 }
  )

  it("has each bill's own status, and is named by the one furthest along", () => {
    expect(listed.billId).toBe("S1196")
    expect(listed.bills.map(b => [b.id, b.stage, b.end])).toEqual([
      ["H1744", "hearing", "study"],
      ["S1196", "reported", null]
    ])
  })

  it("is found under either status, and counted once for each bill", () => {
    expect(hasStanding(listed, "advanced")).toBe(true)
    expect(hasStanding(listed, "aside")).toBe(true)
    expect(hasStanding(listed, "law")).toBe(false)
    expect(countStandings([listed])).toMatchObject({ advanced: 1, aside: 1 })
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
    expect(matchedAs(ponds(), "fences")).toMatchObject({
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
      earlier: [
        {
          id: "H5",
          title: "An Act about firearms in ponds",
          numbers: ["H5"],
          testimony: 0
        }
      ]
    }
    expect(matches(tenants, "renters")).toBe(true)
    expect(matches(tenants, "protect renters")).toBe(true)
    expect(matches(tenants, "landlords")).toBe(false)
    expect(matches(tenants, "guns")).toBe(true)
    expect(matchedAs(tenants, "guns")).toEqual(tenants.earlier[0])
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

describe("an idea with several versions", () => {
  const listed = (
    all: ReturnType<typeof record>[],
    ...heard: string[]
  ): ReturnType<typeof listProposals> =>
    listProposals([at(1, 1000, heard)], new Map(all.map(b => [b.id, b])), {
      now: 3000
    })
  const replacedBy = (by: string): [string, string][] => [
    ["Senate", `New draft substituted, see ${by}`]
  ]

  it("is listed at its latest, with every one before it folded", () => {
    const phones = [
      record("S1", "An Act on phones", [["Senate", "Accompanied a new draft, see S20"]]), // prettier-ignore
      record("S20", "An Act on phones in schools", replacedBy("S30")),
      record("S30", "An Act on phones in schools", [["Senate", "Passed to be engrossed"]]) // prettier-ignore
    ]
    const [only, ...more] = listed(phones, "S1")
    expect(more).toEqual([])
    expect(only.id).toBe("S30")
    expect(only.earlier.map(e => e.id)).toEqual(["S20", "S1"])
    // A new draft of one bill replaced nothing else.
    expect(only.joined).toBeUndefined()
  })

  it("is folded under both, where its two bills went into different ones", () => {
    const text = { proposal: ["H1", "S1"] }
    const privacy = [
      record("H1", "An Act on data", replacedBy("H9"), text),
      record("S1", "An Act on data", replacedBy("S9"), text),
      record("H9", "An Act on privacy", [["House", "Passed to be engrossed"]]),
      record("S9", "An Act on privacy", [["Senate", "Bill reported favorably by committee"]]) // prettier-ignore
    ]
    expect(
      listed(privacy, "H1", "S1").map(p => [p.id, p.earlier.map(e => e.id)])
    ).toEqual([
      ["H9", ["H1"]],
      ["S9", ["H1"]]
    ])
  })

  it("counts what was attached to a bill", () => {
    const [bears] = listed(
      [
        record("S36", "An Act on faces", [["Senate", "Accompanied S43"]]),
        record("S43", "An Act on bears", [["Senate", "Bill reported favorably by committee"]]) // prettier-ignore
      ],
      "S36",
      "S43"
    )
    expect(bears).toMatchObject({
      id: "S43",
      joined: { replaced: 0, attached: 1 }
    })
    expect(bears.earlier.map(e => e.id)).toEqual(["S36"])
  })
})
