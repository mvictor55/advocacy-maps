import type { MemberSearchIndex } from "../db"
import type { HearingRecord } from "../issues/catalog"
import {
  BillRecord,
  CommitteeRecord,
  givesAddress,
  lastSentTo,
  peopleOf,
  sortBills,
  subjectOf,
  toEntries,
  toHearings,
  toListed,
  votesOf
} from "./load"

jest.mock("typesense", () => ({ SearchClient: jest.fn() }))

const line = (Action: string, Date = "2025-02-27T10:00:00", Branch = "House") =>
  ({ Action, Date, Branch } as BillRecord["history"] extends
    | (infer L)[]
    | undefined
    ? L
    : never)

const bill = (id: string, ...actions: string[]): BillRecord => ({
  id,
  history: actions.map(action => line(action)),
  content: { Title: `An Act relative to ${id}`, LegislationTypeName: "Bill" }
})

const record = (
  id: string,
  FullName: string,
  content: Partial<CommitteeRecord["content"]> = {},
  over: Partial<CommitteeRecord> = {}
): CommitteeRecord => ({
  id,
  fetchedAt: "2026-12-28T09:00:00Z",
  members: [],
  content: { FullName, Branch: "Joint", ...content },
  ...over
})

const HWM = "House Committee on Ways and Means"

describe("the last committee a bill was sent to", () => {
  it("is read from its history", () => {
    const sent = [
      line("Referred to the committee on Ponds"),
      line("Senate concurred"),
      line(
        "Reported favorably by committee and referred to the committee on House Ways and Means"
      ),
      line("Reporting date extended to Monday, June 15, 2026")
    ]
    expect(lastSentTo(sent, HWM)).toBe(true)
    expect(lastSentTo(sent, "Joint Committee on Ponds")).toBe(false)
    expect(lastSentTo(sent.slice(0, 2), "Joint Committee on Ponds")).toBe(true)
  })

  it("tells the two chambers' committees of one name apart", () => {
    const sent = [line("Referred to the committee on Senate Ways and Means")]
    expect(lastSentTo(sent, "Senate Committee on Ways and Means")).toBe(true)
    expect(lastSentTo(sent, HWM)).toBe(false)
  })

  it("reads the wordings of a referral", () => {
    for (const action of [
      "Read; and referred to the committee on House Ways and Means",
      "Discharged to the committee on House Ways and Means",
      "Referred to the committee on House Ways and Means with the amendment pending"
    ])
      expect(lastSentTo([line(action)], HWM)).toBe(true)
    expect(
      lastSentTo(
        [
          line(
            "Referred, pursuant to an order adopted by the two branches, to the committee on the Judiciary"
          )
        ],
        "Joint Committee on the Judiciary"
      )
    ).toBe(true)
    expect(lastSentTo([line("Senate concurred")], HWM)).toBe(false)
    expect(lastSentTo([], HWM)).toBe(false)
  })
})

describe("a committee's bills", () => {
  const TO_US = "Referred to the committee on House Ways and Means"
  const TO_PONDS = "Referred to the committee on Ponds"
  const lists = record("H34", HWM, {
    DocumentsBeforeCommittee: ["H1", "H2", "H3", "H9"],
    ReportedOutDocuments: ["H1", "H4", "H8"]
  })

  it("goes by the bills' own records, and by their histories where the lists differ", () => {
    const { before, out } = sortBills(
      HWM,
      lists,
      // H5's own record names the committee; its list has not caught up.
      [bill("H1", TO_US), bill("H5", TO_US)],
      // H2's history bears the list out, and H3's does not.
      [bill("H2", TO_US), bill("H3", TO_US, TO_PONDS), bill("H4", TO_US)]
    )
    expect(before.map(b => b.id)).toEqual(["H1", "H5", "H2"])
    // H1 sent part of itself on and is still before the committee; MAPLE has
    // no copy of H8.
    expect(out.map(b => b.id)).toEqual(["H4"])
  })

  it("has none in a session whose bills have not come", () => {
    const fresh = record("H34", HWM)
    expect(sortBills(HWM, fresh, [], [])).toEqual({ before: [], out: [] })
  })

  it("lists each in a line, the latest acted on first", () => {
    const old = bill("H10", "Referred to the committee on Ponds")
    const later: BillRecord = {
      ...bill("H2"),
      history: [line("Read second", "2026-03-18T00:00:00")],
      testimonyCount: 4
    }
    const same: BillRecord = { ...old, id: "H9" }
    expect(toListed([old, later, same])).toEqual([
      ["H2", "H2", "filed", 4, "2026-03-18"],
      ["H9", "H10", "inCommittee", 0, "2025-02-27"],
      ["H10", "H10", "inCommittee", 0, "2025-02-27"]
    ])
  })

  it("counts co-signs apart from testimony, where there are any", () => {
    const counted = { ...bill("H1"), testimonyCount: 3, cosignCount: 7 }
    const none = { ...bill("H2"), testimonyCount: 3, cosignCount: 0 }
    const [first, second] = toListed([counted, none])
    expect(first).toEqual(["H1", "H1", "filed", 3, "", 7])
    expect(second).toEqual(["H2", "H2", "filed", 3, ""])
  })

  it("reads how an initiative petition came out from its ballot question", () => {
    const petition = bill(
      "H5000",
      "Referred to the Special Joint Committee on Initiative Petitions",
      "Placed on file"
    )
    const ballot = {
      id: "25-01",
      electionYear: 2024,
      ballotStatus: "rejected",
      ballotQuestionNumber: 4
    } as const
    expect(toListed([petition])[0][2]).toBe("noResult")
    expect(toListed([petition], new Map([["H5000", ballot]]))[0][2]).toBe(
      "rejected"
    )
  })

  it("cuts a title that lists all a bill does at a whole word", () => {
    const long = bill("H1")
    long.content!.Title = `An Act making ${"many appropriations, ".repeat(30)}`
    const [[, title]] = toListed([long])
    expect(title.length).toBeLessThanOrEqual(201)
    expect(title).toMatch(/(many|appropriations)…$/)
  })
})

describe("the list of committees", () => {
  it("is in order of name, whatever the count of bills", () => {
    const bills = (n: number) => ({
      DocumentsBeforeCommittee: Array.from({ length: n }, (_, i) => `H${i}`)
    })
    const entries = toEntries(194, [
      record("J19", "Joint Committee on the Judiciary", bills(1)),
      record("J30", "Joint Committee on Tourism, Arts", bills(90)),
      record("J11", "Joint Committee on Financial Services", bills(2)),
      record("J34", "Joint Committee on Racial Equity"),
      record("TS30", "Temporary Senate Committee on Ways and Means", bills(3)),
      record("J99", "Joint Committee on Mills", bills(3), {
        fetchedAt: "2025-06-27T09:00:00Z"
      })
    ])
    expect(entries.map(e => e.code)).toEqual(["J11", "J19", "J30"])
  })

  it("is empty before a session's bills are sent to committees", () => {
    expect(
      toEntries(194, [record("J28", "Joint Committee on Housing")])
    ).toEqual([])
    expect(toEntries(194, [])).toEqual([])
  })

  it("names a committee by its subject", () => {
    expect(subjectOf("Joint Committee on the Judiciary")).toBe("Judiciary")
    expect(subjectOf(HWM)).toBe("Ways and Means")
  })
})

describe("who is on a committee", () => {
  const index = {
    senators: [
      { MemberCode: "MAB0", Name: "Marisol A. Brandt", Branch: "Senate" }
    ],
    representatives: [
      { MemberCode: "RTE1", Name: "Rowan T. Ellery, Jr.", Branch: "House" },
      { MemberCode: "IOR1", Name: "Imani Okafor-Reyes", Branch: "House" },
      { MemberCode: "AAA1", Name: "Zed Abbot", Branch: "House" }
    ]
  } as unknown as MemberSearchIndex

  it("puts the chairs first, then the rest by last name", () => {
    const people = peopleOf(
      record(
        "J28",
        "Joint Committee on Housing",
        {
          HouseChairperson: { MemberCode: "IOR1" },
          SenateChairperson: { MemberCode: "MAB0" }
        },
        {
          members: ["RTE1", "IOR1", "MAB0", "AAA1", "GON1"].map(id => ({
            id,
            name: `As listed ${id}`
          }))
        }
      ),
      index
    )
    expect(people.chairs.map(p => [p.name, p.chamber])).toEqual([
      ["Marisol A. Brandt", "Senate"],
      ["Imani Okafor-Reyes", "House"]
    ])
    // One who has left the session's list keeps the name the committee has.
    expect(people.members.map(p => [p.name, p.chamber])).toEqual([
      ["Zed Abbot", "House"],
      ["Rowan T. Ellery, Jr.", "House"],
      ["As listed GON1", null]
    ])
  })

  it("is nobody until members are named", () => {
    const empty = record("J28", "Joint Committee on Housing", {
      HouseChairperson: null,
      SenateChairperson: null
    })
    expect(peopleOf(empty, undefined)).toEqual({ chairs: [], members: [] })
    expect(peopleOf({ ...empty, members: undefined }, undefined)).toEqual({
      chairs: [],
      members: []
    })
  })
})

describe("a committee's votes", () => {
  const members = (...codes: string[]) =>
    codes.map(MemberCode => ({ MemberCode }))
  const report = (
    CommitteeCode: string,
    Action: string,
    Vote?: {
      Question: string
      Date: string
      Favorable: string[]
      Adverse?: string[]
    }
  ) => ({
    Action,
    Committee: { CommitteeCode },
    Votes: Vote
      ? [
          {
            Question: Vote.Question,
            Date: Vote.Date,
            Vote: [
              {
                Favorable: members(...Vote.Favorable),
                Adverse: members(...(Vote.Adverse ?? []))
              }
            ]
          }
        ]
      : []
  })
  const reported = (id: string, ...reports: ReturnType<typeof report>[]) =>
    ({
      ...bill(id),
      content: { Title: id, CommitteeRecommendations: reports }
    } as unknown as BillRecord)
  const poll = {
    Question: "Poll to report to a study order",
    Date: "2026-03-18T10:00:00",
    Favorable: ["AAA1", "RTE1"],
    Adverse: ["IOR1"]
  }

  it("lists one vote on many bills once, the latest first", () => {
    const { votes, voters, votedOn } = votesOf(
      "J28",
      [
        reported("H1", report("J28", "Study", poll)),
        reported("H2", report("J28", "Study", poll)),
        reported(
          "H3",
          report("J28", "Favorable", { ...poll, Date: "2026-05-01T00:00:00" })
        ),
        // Reported with no vote on record.
        reported("H4", report("J28", "Favorable")),
        // Another committee's vote.
        reported("H5", report("H34", "Favorable", poll))
      ],
      code => `Name of ${code}`
    )
    expect(votes.map(v => [v.action, v.date, v.bills])).toEqual([
      ["Favorable", "2026-05-01", ["H3"]],
      ["Study", "2026-03-18", ["H1", "H2"]]
    ])
    expect(votedOn).toBe(3)
    expect(votes[1].favorable.map(i => voters[i])).toEqual([
      "Name of AAA1",
      "Name of RTE1"
    ])
    expect(votes[1].adverse.map(i => voters[i])).toEqual(["Name of IOR1"])
  })

  it("has none where none are posted", () => {
    expect(
      votesOf("J28", [reported("H4", report("J28", "Favorable"))], c => c)
    ).toEqual({ votes: [], voters: [], votedOn: 0 })
  })
})

describe("a committee's hearings", () => {
  const now = Date.parse("2026-03-18T12:00:00-04:00")
  const hearing = (
    eventId: number,
    days: number,
    over: Partial<HearingRecord> = {}
  ): HearingRecord => ({
    eventId,
    startsAt: now + days * 86400000,
    committeeCode: "H34",
    agendaTopics: ["Matters concerning ponds"],
    billNumbers: ["H1", "H1", "H2"],
    ...over
  })

  it("are those coming up, the next first, and those held, the latest first", () => {
    const { upcoming, past } = toHearings(
      "H34",
      [
        hearing(1, -30),
        hearing(2, 9),
        hearing(3, -2, { committeeCode: "J39", billNumbers: undefined }),
        hearing(4, 3, { agendaTopics: ["Bills"] })
      ],
      now
    )
    expect(upcoming.map(h => h.id)).toEqual([4, 2])
    expect(past.map(h => h.id)).toEqual([3, 1])
    expect(past[1]).toEqual({
      id: 1,
      startsAt: now - 30 * 86400000,
      name: "Ponds",
      billCount: 2,
      joint: false
    })
    expect(past[0]).toMatchObject({ joint: true, billCount: 0 })
    // A committee that gave no subject.
    expect(upcoming[0].name).toBeNull()
  })

  it("writes a subject that is a bill's number as the site writes them", () => {
    const { past } = toHearings(
      "H34",
      [hearing(1, -1, { agendaTopics: ["H5681"] })],
      now
    )
    expect(past[0].name).toBe("H.5681")
  })

  it("can be none", () => {
    expect(toHearings("H34", [], now)).toEqual({ upcoming: [], past: [] })
  })
})

it("knows a description that gives an address for testimony", () => {
  expect(givesAddress("Written testimony goes to ponds@example.com")).toBe(true)
  expect(givesAddress("It shall consider all matters on ponds.")).toBe(false)
  expect(givesAddress("Reach the office at ponds@example.com")).toBe(false)
})
