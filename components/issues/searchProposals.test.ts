import type { IndexedHearing } from "./catalog"
import { proposalsFound } from "./searchProposals"

// The search server is not reached here.
jest.mock("typesense", () => ({ SearchClient: jest.fn() }))
jest.mock("../hearing/hearing", () => ({
  fetchHearingData: jest.fn(),
  fetchTranscriptionData: jest.fn()
}))

const hearing = (
  id: number,
  committeeCode: string,
  billIds: string[]
): IndexedHearing => ({
  id,
  startsAt: id * 1000,
  committee: null,
  committeeCode,
  label: "",
  billIds
})

const bill = (id: string, actions: string[] = []) => ({
  id,
  title: `An Act about ${id}`,
  actions
})

const bills = new Map(
  [
    bill("H1", ["Accompanied a new draft, see H90"]),
    bill("H90", ["New draft of H1"]),
    bill("H2"),
    bill("H3")
  ].map(b => [b.id, b])
)

describe("proposalsFound", () => {
  it("follows a later number to the proposal and issue it was heard under", () => {
    const [hit] = proposalsFound(
      ["H90"],
      [hearing(1, "J28", ["H1", "H2", "H400"])],
      bills
    )
    expect(hit.issueKey).toBe("housing")
    expect(hit.proposal).toMatchObject({ id: "H1", billId: "H90" })
  })

  it("keeps the search's order, and leaves out what it did not find", () => {
    const hits = proposalsFound(
      ["H2", "H1"],
      [hearing(1, "J28", ["H1", "H2", "H3"])],
      bills
    )
    expect(hits.map(hit => hit.proposal.id)).toEqual(["H2", "H1"])
  })

  it("tells what a title matched from what only a summary did", () => {
    const hits = proposalsFound(
      ["H2", "H3"],
      [hearing(1, "J28", ["H2", "H3"])],
      bills,
      new Set(["H2"])
    )
    expect(hits.map(hit => [hit.proposal.id, hit.named])).toEqual([
      ["H2", true],
      ["H3", false]
    ])
  })

  it("puts a bill no hearing heard under the issue of its committee", () => {
    const hits = proposalsFound(
      ["H7", "H8"],
      [],
      new Map([
        ["H7", { ...bill("H7"), committee: "J28" }],
        ["H8", { ...bill("H8"), committee: "H34" }]
      ])
    )
    expect(
      hits.map(hit => [hit.proposal.id, hit.proposal.hearingId, hit.issueKey])
    ).toEqual([["H7", null, "housing"]])
  })

  it("leaves out a hearing no issue holds", () => {
    expect(proposalsFound(["H2"], [hearing(1, "X99", ["H2"])], bills)).toEqual(
      []
    )
  })
})
