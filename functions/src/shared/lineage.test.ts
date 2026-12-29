import {
  lineageLinks,
  lineageReach,
  lineageRefs,
  onwardLinks,
  ThreadBill,
  unknownRefs
} from "./lineage"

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

it("follows the draft a chamber took over a slip in the one recommended", () => {
  const recommended =
    "Committee recommended ought to pass with an amendment, substituting therefor a bill with the same title, see H4360"
  const links = (actions: string[]) =>
    lineageLinks(bill("H3402", actions)).map(link => link.to)
  expect(links([recommended, "New draft substituted, see H4363"])).toEqual([
    "H4363"
  ])
  expect(links([recommended])).toEqual(["H4360"])
})

describe("a conference committee's report", () => {
  const onward = (actions: string[]) =>
    onwardLinks(bill("H1", actions)).map(link => link.to)

  it("carries on the bill it settles", () => {
    expect(onward(["Reported by H5350"])).toEqual(["H5350"])
    expect(onward(["Reported S3315"])).toEqual(["S3315"])
    // On the report, the line says where it came from.
    expect(onward(["Reported on H4206"])).toEqual([])
    expect(lineageRefs("Reported on H4206")).toEqual(["H4206"])
  })

  it("is not a committee's report on part of a bill", () => {
    for (const action of [
      "Reported, in part, by H4000",
      "Reported on a part of H4928",
      "Reported on the residue of H5368",
      "Reported (on the residue) by S1935"
    ]) {
      expect(lineageRefs(action)).toEqual([])
      expect(lineageLinks(bill("H1", [action]))).toEqual([])
    }
  })

  it("is one of a budget, though its record says in part", () => {
    expect(
      onward([
        "Committee of conference appointed - (Michlewitz-Ferrante-Smola)",
        "Reported, in part, by H4240"
      ])
    ).toEqual(["H4240"])
    const report = bill("H4240", [
      "Reported from the committee of conference",
      "Reported on a part of H4001"
    ])
    expect(lineageLinks(report).map(link => link.to)).toEqual(["H4001"])
    expect(onwardLinks(report)).toEqual([])
  })

  it("is followed from its own record where the bill's is behind", () => {
    const bills = new Map(
      [
        bill("S1", ["Accompanied a new draft, see S2581"]),
        bill("S2581", ["New draft of S1", "Committee of conference appointed"]),
        bill("S3315", ["Reported on S2581"])
      ].map(b => [b.id, b])
    )
    expect(lineageReach(bills, onwardLinks)("S1")).toEqual([
      "S1",
      "S2581",
      "S3315"
    ])
  })
})

it("reads a line that ends with a vote", () => {
  expect(
    lineageRefs(
      "Amended by substitution of bill with the same title, see H5478 - 150 YEAS to 0 NAYS (See YEA and NAY No. 206)"
    )
  ).toEqual(["H5478"])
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
