import { query } from "../getStarted/hearings"
import type { IndexedHearing } from "./catalog"
import { readWithLater } from "./histories"
import { proposalsFound, searchProposals } from "./searchProposals"

// The search server is not reached here, nor are the bills' histories read.
jest.mock("typesense", () => ({ SearchClient: jest.fn() }))
jest.mock("../hearing/hearing", () => ({
  fetchHearingData: jest.fn(),
  fetchTranscriptionData: jest.fn()
}))
jest.mock("../getStarted/hearings", () => ({
  ...jest.requireActual("../getStarted/hearings"),
  query: jest.fn()
}))
jest.mock("./histories", () => ({
  ...jest.requireActual("./histories"),
  readWithLater: jest.fn()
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
      194,
      ["H90"],
      [hearing(1, "J28", ["H1", "H2", "H400"])],
      bills
    )
    expect(hit.issueKeys).toEqual(["housing"])
    expect(hit.proposal).toMatchObject({ id: "H90", billId: "H90" })
  })

  it("keeps the search's order, and leaves out what it did not find", () => {
    const hits = proposalsFound(
      194,
      ["H2", "H1"],
      [hearing(1, "J28", ["H1", "H2", "H3"])],
      bills
    )
    expect(hits.map(hit => hit.proposal.id)).toEqual(["H2", "H90"])
  })

  it("tells what a title matched from what only a summary did", () => {
    const hits = proposalsFound(
      194,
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
      194,
      ["H7", "H8"],
      [],
      new Map([
        ["H7", { ...bill("H7"), committee: "J28" }],
        ["H8", { ...bill("H8"), committee: "H34" }]
      ])
    )
    expect(
      hits.map(hit => [
        hit.proposal.id,
        hit.proposal.hearingId,
        ...hit.issueKeys
      ])
    ).toEqual([["H7", null, "housing"]])
  })

  it("leaves out a hearing no issue holds", () => {
    expect(
      proposalsFound(194, ["H2"], [hearing(1, "X99", ["H2"])], bills)
    ).toEqual([])
  })
})

describe("searchProposals", () => {
  type Search = { collection: string; q: string; query_by?: string }
  const asked = jest.mocked(query)
  /** The titles and the summaries that have each word, by bill. */
  const serve = (
    titles: Record<string, string[]>,
    summaries: Record<string, string[]> = {}
  ) =>
    asked.mockImplementation(async searches =>
      (searches as Search[]).map(search => {
        const ids =
          search.collection === "hearings"
            ? []
            : (search.query_by === "summary" ? summaries : titles)[search.q] ??
              []
        return {
          found: ids.length,
          hits:
            search.collection === "hearings"
              ? [
                  {
                    document: {
                      eventId: 1,
                      startsAt: 1000,
                      committeeCode: "J28",
                      agendaTopics: [],
                      billNumbers: ["H1", "H2", "H3"]
                    }
                  }
                ]
              : ids.map(id => ({
                  document: { number: id, title: bills.get(id)?.title }
                }))
        } as any
      })
    )
  const searched = () =>
    (asked.mock.calls[0][0] as Search[]).map(search => [
      search.query_by,
      search.q
    ])

  beforeEach(() => {
    asked.mockReset()
    jest.mocked(readWithLater).mockResolvedValue(bills as any)
  })

  it("finds what the words that mean the same find, the words typed first", async () => {
    serve({ firearms: ["H3"], guns: ["H2"], firearm: ["H3"] })
    const found = await searchProposals(194, "Guns")
    expect(searched()).toEqual([
      ["numberVariants,title", "guns"],
      ["numberVariants,title", "firearms"],
      ["numberVariants,title", "firearm"],
      ["numberVariants,title", "gun"],
      ["summary", "guns"],
      ["summary", "firearms"],
      ["summary", "firearm"],
      ["summary", "gun"]
    ])
    expect(found.q).toBe("Guns")
    expect(
      found.hits.map(hit => [hit.proposal.id, ...hit.issueKeys, hit.named])
    ).toEqual([
      ["H2", "housing", true],
      ["H3", "housing", true]
    ])
  })

  it("keeps apart what only a summary has, under any of the words", async () => {
    serve({ childcare: ["H2"] }, { "child care": ["H2", "H3"] })
    const found = await searchProposals(194, "daycare")
    expect(found.hits.map(hit => [hit.proposal.id, hit.named])).toEqual([
      ["H2", true],
      ["H3", false]
    ])
  })

  it("leaves small words out of what it asks", async () => {
    serve({ "protect ponds": ["H2"] })
    const found = await searchProposals(194, "protect the ponds")
    expect(searched()).toEqual([
      ["numberVariants,title", "protect ponds"],
      ["summary", "protect ponds"]
    ])
    expect(found.hits.map(hit => hit.proposal.id)).toEqual(["H2"])
  })

  it("asks nothing where only small words were typed", async () => {
    const found = await searchProposals(194, "the")
    expect(asked).not.toHaveBeenCalled()
    expect(found).toMatchObject({ q: "the", hits: [], failed: false })
  })
})
