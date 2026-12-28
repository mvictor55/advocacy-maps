import { GroupRecord, SubIssue } from "../shared"
import { planFollower, recordFor } from "./plan"

const roofs: SubIssue = { id: 7, issue: "housing", name: "Roofs", from: [7] }
const bill = (id: string) => ({ id, title: `An Act about ${id}` })
const record: GroupRecord = {
  ...recordFor("u1", 195, roofs),
  billIds: ["H1"],
  added: ["H1"]
}

describe("planFollower", () => {
  it("has nothing to do where nothing is new", () => {
    expect(planFollower(record, roofs, [bill("H1")], new Set())).toBeNull()
  })

  it("follows the new bills, but leaves the reader's own as theirs", () => {
    const plan = planFollower(
      record,
      roofs,
      [bill("H1"), bill("H2"), bill("H3")],
      new Set(["bill-195-H1", "bill-195-H3"])
    )!
    expect(plan.follow).toEqual([{ topicName: "bill-195-H2", billId: "H2" }])
    expect(plan.record).toMatchObject({
      billIds: ["H1", "H2", "H3"],
      added: ["H1", "H2"]
    })
    expect(plan.news).toMatchObject({
      type: "subIssue",
      change: "added",
      header: "Roofs",
      court: "195",
      issueId: "housing",
      subIssueId: 7,
      bills: [bill("H2"), bill("H3")],
      billCount: 2
    })
  })

  it("names a few of many bills and counts them all", () => {
    const many = Array.from({ length: 12 }, (_, i) => bill(`S${i}`))
    const { news } = planFollower(record, roofs, many, new Set())!
    expect(news!.bills).toHaveLength(5)
    expect(news!.billCount).toBe(12)
  })

  it("tells a follower carried over, with bills or without", () => {
    const fresh = recordFor("u1", 195, roofs)
    const plan = planFollower(fresh, roofs, [], new Set(), true)!
    expect(plan.record).toEqual(fresh)
    expect(plan.news).toMatchObject({ change: "carried", billCount: 0 })
  })

  it("takes a closed one off, and says so by the name it was followed under", () => {
    expect(planFollower(record, undefined, [], new Set())).toMatchObject({
      record: null,
      follow: [],
      news: { change: "closed", header: "Roofs", billCount: 1 }
    })
  })
})
