import type { ThreadBill } from "../../functions/src/shared"
import { addProposals } from "../../functions/src/shared"
import { listHearingsWith } from "../getStarted/hearings"
import { loadProposal, ProposalPageProps } from "./loadProposal"
import { listTestimony } from "./testimony"

jest.mock("typesense", () => ({ SearchClient: jest.fn() }))
jest.mock("../hearing/hearing", () => ({
  fetchHearingData: jest.fn(),
  fetchTranscriptionData: jest.fn()
}))
jest.mock("../firebase", () => ({ app: { options: {} }, firestore: {} }))
jest.mock("../db/common", () => ({ loadDoc: jest.fn(async () => undefined) }))
jest.mock("../getStarted/hearings", () => ({ listHearingsWith: jest.fn() }))
jest.mock("./conferenceOn", () => ({ conferenceOn: async () => null }))
jest.mock("./biggerMatches", () => ({ loadInBigger: async () => [] }))
jest.mock("./neighbors", () => ({ readNeighbors: async () => [] }))
jest.mock("./testimony", () => ({
  ...jest.requireActual("./testimony"),
  listTestimony: jest.fn()
}))

/** What the Legislature's record says of each bill, a line for each action. */
const RECORD: Record<string, string[]> = {
  H78: ["2025-11-17 House: Accompanied a new draft, see H4746"],
  H80: ["2025-11-17 House: Accompanied a new draft, see H4746"],
  S33: ["2025-05-12 Senate: Accompanied a new draft, see S2516"],
  S29: ["2025-05-12 Senate: Accompanied a new draft, see S2516"],
  H4746: [
    "2025-11-17 House: New draft of H78 and H80",
    "2025-11-17 House: Bill reported favorably by committee and referred to the committee on House Ways and Means"
  ],
  S2516: [
    "2025-05-12 Senate: New draft of S29 and S33",
    "2025-05-12 Senate: Bill reported favorably by committee and referred to the committee on Senate Ways and Means"
  ],
  H1744: [
    "2025-06-10 Joint: Hearing scheduled for 06/10/2025 from 01:00 PM in A-1",
    "2026-03-26 House: Accompanied a study order, see H5281 (under House Rule 27)"
  ],
  S1196: [
    "2025-06-10 Joint: Hearing scheduled for 06/10/2025 from 01:00 PM in A-1",
    "2026-03-09 Senate: Bill reported favorably by committee and referred to the committee on Senate Ways and Means"
  ],
  S36: ["2025-05-12 Senate: Accompanied S43"],
  S43: [
    "2025-05-12 Senate: Accompanied by S36",
    "2025-05-12 Senate: Bill reported favorably by committee as changed and referred to the committee on Senate Ways and Means"
  ],
  S47: ["2025-05-12 Senate: Accompanied a new draft, see S2515"],
  S2515: [
    "2025-05-12 Senate: New draft of S47",
    "2025-05-12 Senate: Bill reported favorably by committee and referred to the committee on Senate Ways and Means"
  ],
  S3092: ["2026-08-06 Senate: New draft substituted (Creem), see S3249"],
  S3094: ["2026-08-20 Senate: New draft substituted (Feeney), see S3266"],
  S3249: [
    "2026-08-06 Senate: New draft (Creem) of S3094",
    "2026-08-06 Senate: Passed to be engrossed"
  ],
  H4096: ["2025-10-01 House: Referred to the committee on Election Laws"],
  H341: ["2025-10-01 House: Referred to the committee on Economic Development"],
  S238: [
    "2025-10-01 Senate: Referred to the committee on Economic Development"
  ],
  H5281: ["2026-03-26 House: Study order reported"],
  S3315: ["2026-12-10 Senate: Reported from the committee of conference"]
}
const linesOf = (id: string) =>
  RECORD[id].map(line => {
    const [, Date, Branch, Action] = /^(\S+) (\w+): (.*)$/.exec(line)!
    return { Date: `${Date}T00:00:00`, Branch, Action }
  })
let mockBills: Map<string, ThreadBill>
let mockTexts: Record<string, string>

jest.mock("./histories", () => ({
  readWithLater: async () => mockBills,
  readHistories: async () => mockBills
}))
jest.mock("../db/bills", () => ({
  getBill: async (_court: number, id: string) =>
    mockBills.has(id)
      ? {
          id,
          history: linesOf(id),
          summary: id === "S2515" ? undefined : `What ${id} would do.`,
          content: {
            Title: `An Act on ${id}`,
            LegislationTypeName: id === "H5281" ? "Order" : "Bill",
            DocumentText: mockTexts[id],
            PrimarySponsor:
              id === "S3315"
                ? { Id: null, Name: "Student Learning", Type: 2 }
                : { Id: "AXP1", Name: "Ada Pond", Type: 1 }
          }
        }
      : undefined
}))

beforeEach(async () => {
  const bills = Object.keys(RECORD).map((id): ThreadBill => {
    const history = linesOf(id)
    return {
      id,
      title: `An Act on ${id}`,
      actions: history.map(h => h.Action),
      branches: history.map(h => h.Branch),
      dates: history.map(h => h.Date),
      lastDate: history[history.length - 1].Date,
      testimony: id === "H78" ? 3 : 0
    }
  })
  // Which bills have the same text is the session's own saved result.
  await addProposals(194, bills)
  mockBills = new Map(bills.map(bill => [bill.id, bill]))
  mockTexts = {}
  ;(listHearingsWith as jest.Mock).mockResolvedValue([])
  ;(listTestimony as jest.Mock).mockResolvedValue([])
})

const page = async (id: string) =>
  (await loadProposal(194, id)) as ProposalPageProps

describe("the one address of a proposal", () => {
  it("is by the first of its bills, where any other leads", async () => {
    expect(await loadProposal(194, "S33")).toEqual({
      moved: "/issues/194/proposals/H80"
    })
    expect((await page("H80")).bills.map(b => b.id)).toEqual(["H80", "S33"])
  })

  it("is not where a bill was replaced: that is another proposal", async () => {
    expect((await page("H4746")).id).toBe("H4746")
    expect((await page("H78")).id).toBe("H78")
  })

  it("is a bill's own page for an order, and none for no bill", async () => {
    expect(await loadProposal(194, "H5281")).toEqual({
      moved: "/bills/194/H5281"
    })
    expect(await loadProposal(194, "H9999")).toBeNull()
  })

  it("is by the first MAPLE has a copy of, where it lacks one", async () => {
    // H99 has S47's text, and is not among the bills here.
    expect(await loadProposal(194, "H99")).toEqual({
      moved: "/issues/194/proposals/S47"
    })
    expect(await page("S47")).toMatchObject({
      id: "S47",
      went: [{ bill: "S47", to: "S2515" }]
    })
  })

  it("has none in a session before the issues'", async () => {
    expect(await loadProposal(193, "H4746")).toEqual({
      moved: "/bills/193/H4746"
    })
  })
})

describe("a combined proposal", () => {
  it("lists the bills it replaced, each with the record's words", async () => {
    const { combined, came } = await page("H4746")
    expect(combined).toEqual({ replaced: ["H78", "H80"], attached: [] })
    expect(came.map(c => [c.bill, c.proposal.id, c.line.action])).toEqual([
      ["H78", "H78", "Accompanied a new draft, see H4746"],
      ["H80", "H80", "Accompanied a new draft, see H4746"]
    ])
    // Their testimony stays on their own pages, which it says how much of.
    expect(came.map(c => c.testimony)).toEqual([3, 0])
  })

  it("is also a bill that others were attached to", async () => {
    expect((await page("S43")).combined).toEqual({
      replaced: [],
      attached: ["S36"]
    })
  })

  it("is not a new draft of one bill", async () => {
    const { combined, came } = await page("S2515")
    expect(combined).toEqual({ replaced: [], attached: [] })
    expect(came.map(c => c.bill)).toEqual(["S47"])
  })
})

describe("what an original's page says of where it went", () => {
  it("names both, for one that went two ways, and where each stands", async () => {
    const { went, bills } = await page("H80")
    expect(
      went.map(w => [w.bill, w.to, w.line.how, w.others, w.now?.fate.stage])
    ).toEqual([
      ["H80", "H4746", "replaced", 1, "reported"],
      ["S33", "S2516", "replaced", 1, "reported"]
    ])
    // Neither is called dead while the bill it went into is alive.
    expect(bills.map(b => b.end)).toEqual([null, null])
  })

  it("says it became the new draft, where that replaced it alone", async () => {
    const [went] = (await page("S47")).went
    expect(went).toMatchObject({ to: "S2515", others: 0, within: false })
  })
})

describe("bills with one text that fared differently", () => {
  it("each have their own status and the Legislature's words for it", async () => {
    const { bills } = await page("H1744")
    expect(bills.map(b => [b.id, b.stage, b.end, b.latest?.action])).toEqual([
      ["S1196", "reported", null, RECORD.S1196[1].split(": ")[1]],
      ["H1744", "hearing", "study", RECORD.H1744[1].split(": ")[1]]
    ])
  })
})

describe("a mistake in the record that MAPLE put right", () => {
  it("leads to the right bill, and is told on both pages", async () => {
    const newton = await page("S3249")
    expect(newton.came.map(c => c.bill)).toEqual(["S3092"])
    expect(newton.corrections).toMatchObject([
      { bill: "S3249", line: "New draft (Creem) of S3094", means: "S3092" }
    ])
    expect((await page("S3092")).went.map(w => w.to)).toEqual(["S3249"])
    // The liquor license bill the record names went another way.
    expect((await page("S3094")).went.map(w => w.to)).toEqual(["S3266"])
  })
})

describe("the rest of the page", () => {
  it("compares the bills' texts, its own and those it came from", async () => {
    mockTexts = { H78: "SECTION 1. Ponds.", H80: "SECTION 1. Lakes and ponds." }
    mockTexts.S33 = mockTexts.H80
    mockTexts.H4746 = "SECTION 1. Lakes and ponds. SECTION 2. Reeds."
    expect(
      (await page("H4746")).texts.map(({ from, to, same }) => [from, to, same])
    ).toEqual([
      ["H78", "H4746", false],
      ["H80", "H4746", false]
    ])
    expect(
      (await page("H80")).texts.map(({ from, to, same }) => [from, to, same])
    ).toEqual([
      ["H80", "S33", true],
      ["H80", "H4746", false]
    ])
  })

  it("has a summary of the bill it came from where it has none", async () => {
    expect((await page("S2515")).summary?.billId).toBe("S47")
    expect((await page("H4746")).summary?.billId).toBe("H4746")
  })

  it("names who filed a bill, and nobody for a conference committee's", async () => {
    const filed = async (id: string) => (await page(id)).record.bills
    expect(await filed("H4096")).toEqual([{ id: "H4096", sponsor: "Ada Pond" }])
    expect(await filed("S3315")).toEqual([{ id: "S3315", sponsor: null }])
  })

  it("names the proposals AI told apart from it, and why", async () => {
    expect((await page("H4096")).apart).toMatchObject([
      { bill: "H4097", by: "ai", checked: false }
    ])
  })

  it("says how its bills differ, and not for one bill", async () => {
    const { differences } = await page("H341")
    expect(differences).toEqual([
      {
        what: expect.any(String),
        says: { H341: "December 15, 2027", S238: "December 15, 2026" }
      }
    ])
    expect((await page("H80")).differences).toEqual([])
  })

  it("says so where the hearings or the testimony can't be read", async () => {
    ;(listHearingsWith as jest.Mock).mockRejectedValue(new Error("offline"))
    ;(listTestimony as jest.Mock).mockRejectedValue(new Error("offline"))
    expect(await page("H78")).toMatchObject({
      hearingsListed: false,
      testimonyListed: false
    })
  })

  it("can be sent to the browser", async () => {
    const read = await page("H80")
    expect(JSON.parse(JSON.stringify(read))).toEqual(read)
  })
})
