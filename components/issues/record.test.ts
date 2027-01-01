import type { IndexedHearing } from "./catalog"
import type { IssueKey } from "../getStarted/issues"
import type { Proposal } from "./proposals"
import { officialTopic } from "./hearingNames"
import {
  heardByChoices,
  recordDay,
  sentTo,
  soleCommittee,
  usualCommittee,
  withPlaces,
  withRecord
} from "./record"

jest.mock("typesense", () => ({ SearchClient: jest.fn() }))
jest.mock("../hearing/hearing", () => ({
  fetchHearingData: jest.fn(),
  fetchTranscriptionData: jest.fn()
}))

const hearing = (
  id: number,
  code: string,
  committee: string,
  billIds: string[],
  label = ""
): IndexedHearing => ({
  id,
  // Ten in the morning in Boston on September 15, 2025, then a day apart.
  startsAt: Date.UTC(2025, 8, 15 + id, 14),
  committee,
  committeeCode: code,
  label,
  billIds
})

const proposal = (n: number, over: Partial<Proposal> = {}): Proposal => ({
  id: `H${n}`,
  hearingId: null,
  billId: `H${n}`,
  title: `An Act about ${n}`,
  numbers: [`H${n}`],
  bills: [{ id: `H${n}`, stage: "hearing", end: null, went: [] }],
  earlier: [],
  hearings: [0],
  stage: "hearing",
  end: null,
  local: false,
  last: "",
  testimony: 0,
  cosigns: 0,
  ...over
})

describe("officialTopic", () => {
  it("quotes the committee's own words", () => {
    expect(officialTopic("Housing", "Joint Committee on Revenue")).toBe(
      "Housing"
    )
    expect(officialTopic("Home rule petitions", null)).toBe(
      "Home rule petitions"
    )
  })

  it.each([
    "",
    "Bill No",
    "Hearing 2",
    "Hearing #4",
    "Late Files",
    "Miscellaneous & Late Files III",
    "Public Safety and Homeland Security"
  ])("leaves out %p, which says nothing", label => {
    expect(
      officialTopic(
        label,
        "Joint Committee on Public Safety and Homeland Security"
      )
    ).toBeNull()
  })

  it("never gives a name MAPLE drafted", () => {
    // Hearing 5240, whose agenda says "Bill No", has a drafted name.
    const { hearings } = withRecord(
      [proposal(1)],
      [hearing(5240, "J28", "Joint Committee on Housing", ["H1"], "Bill No")],
      new Map()
    )
    expect(hearings[5240].topic).toBeNull()
  })
})

describe("withRecord", () => {
  const hearings = [
    hearing(2, "J19", "Joint Committee on the Judiciary", ["S1"], "Hearing 1"),
    hearing(1, "J26", "Joint Committee on Revenue", ["H1", "H9"], "Housing")
  ]

  it("lists every committee that heard any of its numbers, in order", () => {
    const read = withRecord(
      [proposal(1, { numbers: ["H1", "S1"] })],
      hearings,
      new Map()
    )
    expect(read.proposals[0]).toMatchObject({ heardBy: [1, 2], sentTo: null })
    expect(read.hearings).toEqual({
      1: {
        startsAt: hearings[1].startsAt,
        committee: "Revenue Committee",
        code: "J26",
        topic: "Housing"
      },
      2: {
        startsAt: hearings[0].startsAt,
        committee: "Judiciary Committee",
        code: "J19",
        topic: null
      }
    })
  })

  it("says which committee one with no hearing was sent to", () => {
    const { proposals } = withRecord(
      [proposal(3)],
      hearings,
      new Map([
        [
          "H3",
          {
            id: "H3",
            title: "",
            actions: [
              "Referred to the committee on Housing",
              "Senate concurred",
              "Discharged to the committee on Revenue",
              "Discharged to the committee on House Rules"
            ],
            dates: ["2027-02-01", "2027-02-01", "2027-02-20", "2027-03-01"]
          }
        ]
      ])
    )
    expect(proposals[0]).toMatchObject({
      heardBy: [],
      sentTo: { committee: "Revenue Committee", date: "2027-02-20" }
    })
  })
})

it("names a committee on every subject only where a bill had no other", () => {
  const actions = [
    "Read; and referred to the committee on House Ways and Means"
  ]
  const third = "Referred to the committee on Bills in the Third Reading"
  expect(
    sentTo([
      { actions: [...actions, third], dates: ["2025-01-10", "2025-02-25"] }
    ])
  ).toEqual({
    committee: "House Ways and Means Committee",
    date: "2025-01-10"
  })
  expect(sentTo([{ actions: ["Senate concurred"] }])).toBeNull()
})

describe("heardByChoices", () => {
  const range = (from: number, count: number) =>
    Array.from({ length: count }, (_, i) => from + i)
  const ids = (from: number, count: number) =>
    range(from, count).map(n => `H${n}`)
  const hearings = [
    hearing(1, "J28", "Joint Committee on Housing", ids(1, 3)),
    hearing(2, "J26", "Joint Committee on Revenue", ids(3, 10)),
    hearing(3, "J19", "Joint Committee on the Judiciary", ids(20, 9)),
    hearing(4, "J10", "Joint Committee on Municipalities", ids(28, 2))
  ]
  const read = withRecord(
    [...range(1, 12), ...range(20, 10), 40].map(n => proposal(n)),
    hearings,
    new Map()
  )
  const choices = heardByChoices("housing", read.proposals, read.hearings)

  it("has the issue's own committee, any with ten, then the rest", () => {
    expect(
      choices.map(({ value, name, has }) => [
        value,
        name,
        read.proposals.filter(has).length
      ])
    ).toEqual([
      ["J28", "Housing Committee", 3],
      ["J26", "Revenue Committee", 10],
      // Nine and two, with one both heard.
      ["other", null, 10],
      ["none", null, 1]
    ])
  })
})

it("writes a day as the record's lines do", () => {
  expect(recordDay(Date.UTC(2025, 8, 15, 14))).toBe("Sept. 15, 2025")
  // Eight in the evening in Boston is the next day in London.
  expect(recordDay(Date.UTC(2025, 4, 2, 0))).toBe("May 1, 2025")
  expect(recordDay("2025-02-27T10:38:52.38")).toBe("Feb. 27, 2025")
})

describe("withPlaces", () => {
  const hearings = [
    hearing(1, "J26", "Joint Committee on Revenue", ["H1", "S2"]),
    hearing(2, "J28", "Joint Committee on Housing", ["H1", "H3"]),
    hearing(3, "J19", "Joint Committee on the Judiciary", ["S2"])
  ]
  const housing = {
    under: [{ issue: "housing", part: 5240 }]
  } satisfies Partial<Proposal>

  it("has the other issues whose committees heard any of its bills", () => {
    const [one, two, three] = withPlaces(
      194,
      "housing",
      [
        proposal(1, housing),
        proposal(2, { ...housing, numbers: ["H2", "S2"] }),
        proposal(3, housing)
      ],
      hearings
    )
    expect(one.also).toEqual(["taxes"])
    expect(two.also).toEqual(["taxes", "courts"])
    expect(three).not.toHaveProperty("also")
  })

  it("leaves out the page's own issue", () => {
    const at = { ...housing, numbers: ["S2"] }
    expect(
      withPlaces(194, "taxes", [proposal(2, at)], hearings)[0].also
    ).toEqual(["courts"])
  })

  it("says whether the page's own issue has it for its committee", () => {
    const at = (key: IssueKey, numbers: string[]) =>
      withPlaces(194, key, [proposal(1, { ...housing, numbers })], hearings)[0]
    expect(at("taxes", ["S2"])).toMatchObject({ byCommittee: true })
    expect(at("housing", ["H3"])).toMatchObject({ byCommittee: true })
    // Here for its sub-issue alone.
    expect(at("housing", ["S2"])).not.toHaveProperty("byCommittee")
  })

  it("goes by the committee it was sent to, before any has heard it", () => {
    const sent = new Map([["H9", { actions: ["Referred to the committee on Revenue"] }]]) // prettier-ignore
    const [nine] = withPlaces(194, "housing", [proposal(9, housing)], hearings, sent) // prettier-ignore
    expect(nine.also).toEqual(["taxes"])
  })

  describe("where MAPLE chose a second place", () => {
    const courts = {
      under: [{ issue: "courts", part: 5229 }]
    } satisfies Partial<Proposal>
    const heard = [hearing(4, "J19", "Joint Committee on the Judiciary", ["H1892"])] // prettier-ignore
    const on = (key: IssueKey) =>
      withPlaces(
        194,
        key,
        [proposal(1892, { ...courts, numbers: ["H1892"] })],
        heard
      )[0]

    it("names it apart from the record's, on the proposal's own issue", () => {
      expect(on("courts")).toMatchObject({ alsoChosen: ["housing"] })
      expect(on("courts")).not.toHaveProperty("also")
      expect(on("courts")).not.toHaveProperty("chosen")
    })

    it("says why it is there, on the other's", () => {
      expect(on("housing")).toMatchObject({ chosen: true })
      expect(on("housing")).not.toHaveProperty("alsoChosen")
    })

    it("leaves it to the record, once a committee of the issue hears it", () => {
      heard.push(hearing(5, "J28", "Joint Committee on Housing", ["H1892"]))
      expect(on("courts")).toMatchObject({ also: ["housing"] })
      expect(on("courts")).not.toHaveProperty("alsoChosen")
      expect(on("housing")).not.toHaveProperty("chosen")
    })
  })
})

describe("the committee most of a list went to", () => {
  const at = (committee: string) => ({
    startsAt: 0,
    committee,
    code: null,
    topic: null
  })
  const hearings = { 1: at("Revenue Committee"), 2: at("Housing Committee") }
  const heard = (...heardBy: number[]) => proposal(1, { heardBy })
  const sent = (committee: string) =>
    proposal(1, { heardBy: [], sentTo: { committee, date: null } })

  it("is one that more than half of it went to, heard or not", () => {
    const list = [heard(1, 1), sent("Revenue Committee"), heard(2)]
    expect(usualCommittee(list, hearings)).toBe("Revenue Committee")
    // Half is not most.
    expect(usualCommittee([...list, heard(2)], hearings)).toBeNull()
  })

  it("is none for a list of one, or of none", () => {
    expect(usualCommittee([heard(1)], hearings)).toBeNull()
    expect(usualCommittee([], hearings)).toBeNull()
    expect(usualCommittee([proposal(1), proposal(2)], {})).toBeNull()
  })
})

describe("the one committee of a proposal's record", () => {
  const at = (committee: string) => ({ committee })
  const sentTo = { committee: "Joint Committee on Housing", date: null }

  it("is who heard it or, before any did, who it was sent to", () => {
    const hearings = [at("Joint Committee on Revenue")]
    expect(soleCommittee({ hearings, sentTo: null })).toBe(
      "Joint Committee on Revenue"
    )
    expect(soleCommittee({ hearings: [], sentTo })).toBe(sentTo.committee)
  })

  it("is none where there are two, or none is on record", () => {
    const hearings = [at("Joint Committee on Revenue"), at(sentTo.committee)]
    expect(soleCommittee({ hearings, sentTo: null })).toBeNull()
    expect(soleCommittee({ hearings: [], sentTo: null })).toBeNull()
  })
})
