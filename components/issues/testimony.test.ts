import { excerptOf, rollUp, TestimonyRecord } from "./testimony"

// The search server is not reached here.
jest.mock("typesense", () => ({ SearchClient: jest.fn() }))
jest.mock("../hearing/hearing", () => ({
  fetchHearingData: jest.fn(),
  fetchTranscriptionData: jest.fn()
}))

const filed = (
  id: string,
  billId: string,
  over: Partial<TestimonyRecord> = {}
): TestimonyRecord => ({
  id,
  billId,
  position: "endorse",
  content: "Ponds need   lifeguards.",
  authorUid: "u1",
  authorDisplayName: "River Stone",
  publishedAt: 1000,
  ...over
})

describe("rollUp", () => {
  it("shows one text an author filed on several bills once", () => {
    const [entry, ...rest] = rollUp([
      filed("t2", "S20", { publishedAt: 2000 }),
      filed("t1", "H10", { content: "ponds need lifeguards." }),
      filed("t3", "H10", { publishedAt: 3000 })
    ])
    expect(rest).toEqual([])
    expect(entry).toEqual({
      id: "t1",
      author: "River Stone",
      position: "endorse",
      bills: ["H10", "S20"],
      publishedAt: 1000,
      excerpt: "ponds need lifeguards."
    })
  })

  it("keeps apart another author, another text and another position", () => {
    const entries = rollUp([
      filed("t1", "H10"),
      filed("t2", "H10", { authorUid: "u2", publishedAt: 4000 }),
      filed("t3", "S20", { content: "Docks too.", publishedAt: 3000 }),
      filed("t4", "S20", { position: "oppose", publishedAt: 2000 })
    ])
    expect(entries.map(e => e.id)).toEqual(["t2", "t3", "t4", "t1"])
  })
})

describe("excerptOf", () => {
  it("drops markup and extra space", () => {
    expect(excerptOf("<p>Ponds   need</p>\n<p>lifeguards.</p>")).toBe(
      "Ponds need lifeguards."
    )
  })

  it("cuts a long text at a word", () => {
    const excerpt = excerptOf("word ".repeat(100))
    expect(excerpt.length).toBeLessThanOrEqual(281)
    expect(excerpt.endsWith("word…")).toBe(true)
  })
})
