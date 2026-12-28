import { PRIMARY_CARE } from "./primaryCare.fixture"
import { votesOf } from "./votes"

const bills = PRIMARY_CARE.map(bill => ({
  id: bill.id,
  history: bill.history.map(h => ({
    Date: h.date,
    Branch: h.branch,
    Action: h.action
  }))
}))

describe("votesOf, on the primary care thread", () => {
  const votes = votesOf(194, bills)

  it("lists the roll calls on every bill number, oldest first", () => {
    expect(
      votes.map(v => `${v.date} ${v.bill} ${v.id} ${v.yeas}-${v.nays}`)
    ).toEqual([
      "2026-06-18 S3116 senate-193 5-33",
      "2026-06-18 S3116 senate-194 5-33",
      "2026-06-18 S3116 senate-196 5-33",
      "2026-06-18 S3141 senate-197 35-4",
      "2026-07-30 S3141 house-252 158-0",
      "2026-07-30 S3141 house-253 158-0"
    ])
  })

  it("tells a vote on the bill from a vote on an amendment", () => {
    expect(votes.map(v => [v.question, v.onAmendment])).toEqual([
      ["Amendment #37 (Rowe) rejected", true],
      ["Amendment #39 (Rowe) rejected", true],
      ["Amendment #60 (Rowe) rejected", true],
      ["Passed to be engrossed", false],
      ["Consolidated amendment A adopted", true],
      ["Passed to be engrossed", false]
    ])
  })

  it("links the legislature's roll call", () => {
    expect(votes[3].url).toBe(
      "https://malegislature.gov/RollCall/194/SenateRollCall197.pdf"
    )
    expect(votes[5].url).toBe(
      "https://malegislature.gov/RollCall/194/HouseRollCall253.pdf"
    )
  })
})

describe("votesOf", () => {
  it("lists a roll call two bills cite once, and leaves out a quorum call", () => {
    const line = (Action: string) => ({
      Date: "2026-03-05T00:00:00",
      Branch: "House",
      Action
    })
    const votes = votesOf(194, [
      {
        id: "H10",
        history: [
          line("Quorum roll call - 150 YEAS to 0 NAYS (See YEA and NAY No. 8)"),
          line("Enacted - 151 YEAS to 2 NAYS (See YEA and NAY No. 9)")
        ]
      },
      {
        id: "S20",
        history: [line("Enacted - 151 YEAS to 2 NAYS (See YEA and NAY No. 9)")]
      }
    ])
    expect(votes.map(v => [v.bill, v.id, v.question])).toEqual([
      ["H10", "house-9", "Enacted"]
    ])
  })
})
