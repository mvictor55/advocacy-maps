import { GroupRecord, Move, SubIssue } from "../shared"
import {
  groupMovedOn,
  planFollower,
  planMoves,
  recordFor,
  toldBy
} from "./plan"

const roofs: SubIssue = {
  id: 7,
  issue: "housing",
  name: "Roofs"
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

describe("planMoves", () => {
  const proposal: GroupRecord = {
    type: "thread",
    topicName: "thread-194-H1",
    uid: "u1",
    billIds: ["H1", "S1"],
    added: ["H1", "S1"],
    threadLookup: {
      court: 194,
      billId: "H1",
      title: "An Act to insure old roofs"
    }
  }
  const move = (from: string, to: string, rest: Partial<Move> = {}): Move => ({
    from,
    to,
    how: "replaced",
    drafted: true,
    action: `Accompanied a new draft, see ${to}`,
    on: from,
    date: null,
    first: { action: "", date: null },
    ...rest
  })
  const titleOf = (id: string) => `An Act about ${id}`

  it("has nothing to do where the proposal has not moved", () => {
    expect(planMoves(proposal, [], new Set())).toBeNull()
    expect(planMoves(proposal, [move("S1", "H1")], new Set())).toBeNull()
  })

  it("follows where a proposal's bills went, and has which to tell of", () => {
    const moves = [move("H1", "H40"), move("S1", "S50")]
    const plan = planMoves(
      proposal,
      [...moves, move("S1", "H1")],
      new Set(["bill-194-H1", "bill-194-S1", "bill-194-S50"])
    )!
    // One they follow already is left as theirs.
    expect(plan.follow).toEqual([{ topicName: "bill-194-H40", billId: "H40" }])
    expect(plan.record).toMatchObject({
      billIds: ["H1", "S1", "H40", "S50"],
      added: ["H1", "S1", "H40"]
    })
    expect(plan.moves).toEqual(moves)
  })

  it("says a move of two bills into one once, in the record's words", () => {
    const action = "Accompanied <b>S43</b>"
    const news = groupMovedOn(
      proposal,
      [
        move("S1", "S43", { how: "attached", drafted: false, action }),
        move("H1", "S43", { how: "attached", drafted: false, action }),
        move("S43", "S90")
      ],
      titleOf
    )
    expect(news).toMatchObject({
      type: "movedOn",
      group: "thread",
      header: "An Act to insure old roofs",
      path: "/issues/194/proposals/H1#follow",
      moves: [
        {
          from: ["H1", "S1"],
          to: "S43",
          title: "An Act about S43",
          how: "attached",
          action: "Accompanied S43"
        },
        { from: ["S43"], to: "S90", drafted: true }
      ],
      moveCount: 2
    })
  })

  it("names a few of many moves and counts them all", () => {
    const many = Array.from({ length: 12 }, (_, i) => move("H1", `S${i + 100}`))
    const news = groupMovedOn(proposal, many, titleOf)!
    expect(news.moves).toHaveLength(5)
    expect(news.moveCount).toBe(12)
  })

  it("is told by something that has both ends of the move", () => {
    const told = toldBy([{ ...proposal, billIds: ["H1", "S1", "H40"] }])
    expect(told(move("H1", "H40"))).toBe(true)
    expect(told(move("H2", "H40"))).toBe(false)
  })
})
