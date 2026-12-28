import type { CommitteeRecommendation } from "../hearing/hearing"
import { codesIn, reportsOf } from "./reports"

const member = (MemberCode: string) => ({ GeneralCourtNumber: 194, MemberCode })

// Shaped as the legislature's record has a bill's committee reports; the
// members are invented.
const recommendations: CommitteeRecommendation[] = [
  { Action: "Favorable", Committee: { CommitteeCode: "J24" } as never },
  {
    Action: "Favorable with Amendment",
    Committee: { CommitteeCode: "S30" } as never,
    Votes: [
      {
        Question: "Ought to pass with an amendment - New Draft",
        Date: "2026-06-11T11:45:00",
        Vote: [
          { Favorable: [member("AAA1"), member("BBB1")] },
          { ReserveRight: [member("CCC1")], NoVoteRecorded: [member("DDD1")] }
        ]
      } as never
    ]
  },
  { Action: "Place in OD", Committee: { CommitteeCode: "H52" } as never }
]

const names = {
  committee: (code: string) =>
    ({ J24: "Joint Committee on Ponds", S30: "Senate Committee on Reeds" }[
      code
    ]),
  member: (code: string) => ({ AAA1: "Ada Pond", CCC1: "Cy Reed" }[code])
}

describe("codesIn", () => {
  it("lists each committee and voting member once", () => {
    expect(codesIn([{ recommendations }, { recommendations }])).toEqual({
      committees: ["J24", "S30", "H52"],
      members: ["AAA1", "BBB1", "CCC1", "DDD1"]
    })
    expect(codesIn([{ recommendations: undefined }])).toEqual({
      committees: [],
      members: []
    })
  })
})

describe("reportsOf", () => {
  const reports = reportsOf([{ id: "S867", recommendations }], names)

  it("keeps a recommendation on the proposal, and drops housekeeping with no vote", () => {
    expect(reports.map(r => [r.bill, r.committee.name, r.action])).toEqual([
      ["S867", "Joint Committee on Ponds", "Favorable"],
      ["S867", "Senate Committee on Reeds", "Favorable with Amendment"]
    ])
    expect(reports[0].votes).toEqual([])
  })

  it("names the members by their vote, and keeps a code it has no name for", () => {
    expect(reports[1].votes).toEqual([
      {
        question: "Ought to pass with an amendment - New Draft",
        date: "2026-06-11",
        favorable: [
          { code: "AAA1", name: "Ada Pond" },
          { code: "BBB1", name: null }
        ],
        adverse: [],
        reserveRight: [{ code: "CCC1", name: "Cy Reed" }],
        noVoteRecorded: [{ code: "DDD1", name: null }]
      }
    ])
  })

  it("keeps a housekeeping report that records a vote", () => {
    const voted = reportsOf(
      [
        {
          id: "H1",
          recommendations: [
            {
              Action: "Place in OD",
              Committee: { CommitteeCode: "H52" } as never,
              Votes: [
                {
                  Question: null,
                  Vote: [{ Adverse: [member("AAA1")] }]
                } as never
              ]
            }
          ]
        }
      ],
      names
    )
    expect(voted).toHaveLength(1)
    expect(voted[0].committee).toEqual({ code: "H52", name: null })
    expect(voted[0].votes[0].adverse).toEqual([
      { code: "AAA1", name: "Ada Pond" }
    ])
  })
})
