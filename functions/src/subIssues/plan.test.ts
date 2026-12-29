import { GroupRecord, SubIssue } from "../shared"
import { planFollower, planNumbers, recordFor } from "./plan"

const roofs: SubIssue = {
  id: 7,
  issue: "housing",
  name: "Roofs",
  covers: "Roofs of every kind."
}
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

  it("follows a bill a followed proposal told them of, and says no more", () => {
    const plan = planFollower(
      record,
      roofs,
      [bill("H1"), bill("H2"), bill("H3")],
      new Set(),
      false,
      new Set(["H2"])
    )!
    expect(plan.record!.billIds).toEqual(["H1", "H2", "H3"])
    expect(plan.news).toMatchObject({ bills: [bill("H3")], billCount: 1 })

    const quiet = planFollower(
      record,
      roofs,
      [bill("H1"), bill("H2")],
      new Set(),
      false,
      new Set(["H2"])
    )!
    expect(quiet.record!.billIds).toEqual(["H1", "H2"])
    expect(quiet.follow).toEqual([{ topicName: "bill-195-H2", billId: "H2" }])
    expect(quiet.news).toBeNull()
  })

  it("takes a closed one off, and says so by the name it was followed under", () => {
    expect(planFollower(record, undefined, [], new Set())).toMatchObject({
      record: null,
      follow: [],
      news: { change: "closed", header: "Roofs", billCount: 1 }
    })
  })
})

describe("planNumbers", () => {
  const proposal: GroupRecord = {
    type: "thread",
    topicName: "thread-194-5372-H1",
    uid: "u1",
    billIds: ["H1", "S1"],
    added: ["H1", "S1"],
    threadLookup: {
      court: 194,
      issueId: "insurance",
      hearingId: 5372,
      billId: "H1",
      title: "An Act to insure old roofs"
    }
  }
  const hearing: GroupRecord = {
    type: "hearing",
    topicName: "hearing-194-5372",
    uid: "u1",
    billIds: ["H1", "S1", "H2"],
    added: ["H2"],
    hearingLookup: {
      court: 194,
      issueId: "insurance",
      hearingId: 5372,
      name: "Home Insurance",
      startsAt: 0
    }
  }

  it("has nothing to do where the proposal has not moved", () => {
    expect(
      planNumbers(proposal, [bill("H1"), bill("S1")], new Set())
    ).toBeNull()
  })

  it("follows the numbers a proposal moved to, and says which", () => {
    const plan = planNumbers(
      proposal,
      [bill("H1"), bill("S1"), bill("H40"), bill("S50")],
      new Set(["bill-194-H1", "bill-194-S1", "bill-194-S50"])
    )!
    // One they follow already is left as theirs.
    expect(plan.follow).toEqual([{ topicName: "bill-194-H40", billId: "H40" }])
    expect(plan.record).toMatchObject({
      billIds: ["H1", "S1", "H40", "S50"],
      added: ["H1", "S1", "H40"]
    })
    expect(plan.news).toEqual({
      type: "newNumbers",
      group: "thread",
      header: "An Act to insure old roofs",
      bodyText: "",
      court: "194",
      path: "/issues/194/insurance/5372/H1",
      bills: [bill("H40"), bill("S50")],
      billCount: 2
    })
  })

  it("says it of a hearing, by the hearing's name and page", () => {
    const { news } = planNumbers(hearing, [bill("H40")], new Set())!
    expect(news).toMatchObject({
      group: "hearing",
      // The plain name of hearing 5372, in the case the list writes it.
      header: "Home insurance",
      path: "/hearing/5372",
      billCount: 1
    })
  })

  it("does not tell of a number something else they follow holds", () => {
    const plan = planNumbers(
      hearing,
      [bill("H40"), bill("H41")],
      new Set(["bill-194-H40"]),
      new Set(["H1", "S1", "H40"])
    )!
    // The hearing has it from now on, though the proposal brought the news.
    expect(plan.record.billIds).toEqual(["H1", "S1", "H2", "H40", "H41"])
    expect(plan.record.added).toEqual(["H2", "H41"])
    expect(plan.news).toMatchObject({ bills: [bill("H41")], billCount: 1 })

    const quiet = planNumbers(
      hearing,
      [bill("H40")],
      new Set(),
      new Set(["H40"])
    )!
    expect(quiet.record.billIds).toContain("H40")
    expect(quiet.news).toBeNull()
  })

  it("names a few of many numbers and counts them all", () => {
    const many = Array.from({ length: 12 }, (_, i) => bill(`S${i + 100}`))
    const { news } = planNumbers(hearing, many, new Set())!
    expect(news!.bills).toHaveLength(5)
    expect(news!.billCount).toBe(12)
  })

  it("leaves a sub-issue to its own plan", () => {
    expect(planNumbers(record, [bill("H9")], new Set())).toBeNull()
  })
})
