import { lineageReach, onwardLinks, ThreadBill, unknownRefs } from "./lineage"

// The readings themselves are tested with the pages that show them
// (components/issues/threads.test.ts). These are the links the daily job
// follows for followers (functions/src/subIssues).
const bill = (id: string, actions: string[], title = "An Act"): ThreadBill => ({
  id,
  title,
  actions
})

describe("onwardLinks", () => {
  it("keeps the links that send a bill on to another number", () => {
    const links = onwardLinks(
      bill("H1", [
        "Accompanied by S36",
        "Accompanied a new draft, see H40",
        "Accompanied S43",
        "New draft of H7",
        "Reprinted, as amended, see S50",
        "Accompanied a study order, see H90"
      ])
    )
    expect(links.map(link => link.to)).toEqual(["H40", "S43", "S50"])
  })
})

describe("lineage followed onward only", () => {
  const bills = new Map(
    [
      bill("H1", ["Accompanied a new draft, see H40"]),
      bill("H5", ["Accompanied a new draft, see H40"]),
      bill("H40", ["New draft of H1 and H5", "New draft substituted, see S50"]),
      bill("S50", ["Substituted as a new draft for H40"]),
      bill("H2", ["Accompanied H90"]),
      bill("H90", ["Accompanied by H2", "Accompanied by H3"], "Study Order")
    ].map(b => [b.id, b])
  )

  it("reaches the numbers a bill was sent on to, not the bills beside it", () => {
    expect(lineageReach(bills, onwardLinks)("H1")).toEqual(["H1", "H40", "S50"])
    // Every link, as a thread is joined, takes in the other bill redrafted.
    expect(lineageReach(bills)("H1")).toEqual(["H1", "H40", "H5", "S50"])
  })

  it("does not reach a study order, or go back from a later number", () => {
    expect(lineageReach(bills, onwardLinks)("H2")).toEqual(["H2"])
    expect(lineageReach(bills, onwardLinks)("S50")).toEqual(["S50"])
  })

  it("asks only for the bills that are sent on to", () => {
    const known = new Map(
      [
        bill("H1", ["Accompanied by S36", "Accompanied a new draft, see H40"])
      ].map(b => [b.id, b])
    )
    expect(unknownRefs(known)).toEqual(["S36", "H40"])
    expect(unknownRefs(known, onwardLinks)).toEqual(["H40"])
  })
})
