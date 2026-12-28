import { partsOf, readParts, readPlacedSessions } from "./issueIndex"

jest.mock("../../../functions/src/shared/constants", () =>
  require("../../issues/sessions.fixture").sessions({ next: true })
)

const mockQuery = jest.fn()
jest.mock("../../getStarted/hearings", () => ({
  ...jest.requireActual("../../getStarted/hearings"),
  query: (searches: object[]) => mockQuery(searches)
}))

afterEach(() => mockQuery.mockReset())

const at = Date.UTC(2025, 5, 3, 14)

describe("readPlacedSessions", () => {
  it("asks which sessions have bills in an issue or marked as in none", async () => {
    mockQuery.mockResolvedValue([
      {
        found: 5,
        facet_counts: [
          {
            field_name: "court",
            counts: [
              { value: "193", count: 2 },
              { value: "194", count: 3 }
            ]
          }
        ]
      }
    ])
    expect(await readPlacedSessions()).toEqual([194, 193])
    const [[search]] = mockQuery.mock.calls[0]
    expect(search).toMatchObject({ collection: "bills", facet_by: "court" })
    expect(search.filter_by).toMatch(/^issues:=\[.*\bhousing\b.*,none\]$/)
  })

  it("gives none where the index does not have the field yet", async () => {
    mockQuery.mockRejectedValue(
      new Error("Could not find a filter field named `issues` in the schema.")
    )
    expect(await readPlacedSessions()).toEqual([])
  })
})

describe("partsOf", () => {
  // Of the 193rd session, where Housing goes by its hearings.
  const hearing = (
    eventId: number,
    committeeCode: string,
    topic: string,
    court = 193
  ) => ({
    eventId,
    court,
    startsAt: at + eventId,
    committeeCode,
    agendaTopics: [topic]
  })

  it("names hearings as the issue pages do, under each issue that lists them", () => {
    // The insurance committee's hearing 5187, which transportation lists too.
    const parts = partsOf([
      hearing(5187, "J11", "Auto"),
      hearing(9001, "J28", "Roofs."),
      hearing(9002, "J28", "")
    ])
    const plain = { name: "Auto insurance", startsAt: at + 5187, shared: false }
    expect(parts.get("insurance")?.get(5187)).toEqual(plain)
    expect(parts.get("transportation")?.get(5187)).toEqual(plain)
    expect(parts.get("housing")?.get(9001)?.name).toBe("Roofs")
    expect(parts.get("housing")?.get(9002)?.name).toBeNull()
  })

  it("lists no hearing of an issue that goes by sub-issues there", () => {
    const parts = partsOf([
      hearing(5474, "J28", "Landlord and tenant", 194),
      hearing(9001, "J26", "Roofs", 194)
    ])
    expect(parts.get("housing")?.size).toBe(0)
    expect(parts.get("taxes")?.get(9001)?.name).toBe("Roofs")
  })

  it("marks a name another part of the same issue has", () => {
    const parts = partsOf([
      hearing(9001, "J28", "Late Files"),
      hearing(9002, "J28", "Late files"),
      hearing(9003, "J26", "Late Files")
    ])
    expect(parts.get("housing")?.get(9001)?.shared).toBe(true)
    expect(parts.get("housing")?.get(9002)?.shared).toBe(true)
    expect(parts.get("taxes")?.get(9003)?.shared).toBe(false)
  })
})

describe("readParts", () => {
  it("reads every page of the sessions whose parts are hearings", async () => {
    mockQuery.mockImplementation(async (searches: { page: number }[]) =>
      searches.map(({ page }) => ({
        found: 501,
        hits: [
          {
            document: {
              eventId: 9000 + page,
              court: 193,
              startsAt: at,
              committeeCode: "J28",
              agendaTopics: [`Page ${page}`]
            }
          }
        ]
      }))
    )
    const parts = await readParts([195, 194, 193])
    expect([...parts.get("housing")!.keys()]).toEqual([9001, 9002, 9003])
    expect(mockQuery.mock.calls[0][0][0].filter_by).toBe("court:=[194,193]")
  })

  it("asks nothing for a session that goes by the standing list", async () => {
    await readParts([195])
    expect(mockQuery).not.toHaveBeenCalled()
  })
})
