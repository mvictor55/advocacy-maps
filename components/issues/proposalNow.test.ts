import { readProposalNow, threadRefOf } from "./proposalNow"
import type { ThreadBill } from "./threads"

const line = (Action: string, Branch = "House") => ({ Action, Branch })

const bill = (
  id: string,
  title: string,
  lines: { Action: string; Branch: string }[],
  lastDate = "2026-01-01T00:00:00"
): ThreadBill => ({
  id,
  title,
  actions: lines.map(l => l.Action),
  branches: lines.map(l => l.Branch),
  lastDate
})

let mockBills: ThreadBill[] = []
/** The bills a search by title finds. */
let mockTitled: ThreadBill[] = []
const mockById = (bills: ThreadBill[]) => new Map(bills.map(b => [b.id, b]))
jest.mock("./histories", () => ({
  readWithLater: async (_: number, __: string[], read?: Map<string, any>) =>
    new Map([...mockById(mockBills), ...(read ?? [])]),
  readTitled: async () => mockById(mockTitled)
}))

let mockHearing: unknown
jest.mock("../db/common", () => ({
  loadDoc: async (path: string) =>
    path === "events/hearing-501" ? mockHearing : undefined
}))

const agenda = (...ids: string[]) => ({
  startsAt: { toMillis: () => Date.UTC(2025, 5, 1) },
  content: {
    HearingAgendas: [
      {
        DocumentsInAgenda: ids.map(BillNumber => ({
          BillNumber,
          GeneralCourtNumber: 194,
          Title: "An Act about ponds"
        }))
      }
    ]
  }
})

const at = (asked: string) => readProposalNow(194, 501, asked)

describe("where a bill's proposal is now", () => {
  beforeEach(() => {
    mockTitled = []
    mockHearing = agenda("H1", "S7")
    // H1 was redrafted as H90, which the House passed as H91.
    mockBills = [
      bill("H1", "An Act about ponds", [
        line("Accompanied a new draft, see H90")
      ]),
      bill("S7", "An Act about reeds", [line("Hearing scheduled")]),
      bill(
        "H90",
        "An Act relative to pond safety",
        [
          line("New draft of H1"),
          line("Bill reported favorably by committee"),
          line("New draft substituted, see H91")
        ],
        "2026-02-01T00:00:00"
      ),
      bill(
        "H91",
        "An Act relative to pond safety",
        [line("New draft of H90"), line("Passed to be engrossed")],
        "2026-03-01T00:00:00"
      )
    ]
  })

  it("is the number that carries it, for every number it has left", async () => {
    for (const asked of ["H1", "H90"])
      expect(await at(asked)).toMatchObject({
        id: "H1",
        billId: "H91",
        numbers: ["H1", "H90", "H91"],
        stage: "passedOne",
        last: "2026-03-01T00:00:00",
        moved: true
      })
  })

  it("has not moved on from the number that carries it", async () => {
    expect(await at("H91")).toMatchObject({ billId: "H91", moved: false })
    expect(await at("S7")).toMatchObject({ billId: "S7", moved: false })
  })

  it("is null for a bill the hearing leads nowhere near, or a hearing MAPLE has no record of", async () => {
    expect(await at("H5")).toBeNull()
    expect(await readProposalNow(194, 502, "H1")).toBeNull()
  })

  it("leaves two bills of one title level until one of them gets further", async () => {
    mockHearing = agenda("H1", "S1")
    const senate = (...lines: ReturnType<typeof line>[]) =>
      bill(
        "S1",
        "An Act about ponds",
        [line("Referred to the committee on Ponds", "Senate"), ...lines],
        "2026-04-01T00:00:00"
      )
    const house = bill("H1", "An Act about ponds", [
      line("Referred to the committee on Ponds")
    ])
    mockBills = [house, senate()]
    expect(await at("H1")).toMatchObject({ billId: "S1", moved: false })

    mockBills = [
      house,
      senate(line("Bill reported favorably by committee", "Senate"))
    ]
    expect(await at("H1")).toMatchObject({ billId: "S1", moved: true })
    expect(await at("S1")).toMatchObject({ billId: "S1", moved: false })
  })

  it("ends with the number that became law, whatever came after", async () => {
    mockHearing = agenda("H1")
    mockBills = [
      bill("H1", "An Act about ponds", [
        line("Chapter 9 of the Acts of 2026", "Executive"),
        line("Item vetoed, see H95")
      ]),
      bill(
        "H95",
        "A message from the Governor",
        [line("Referred to the committee on Ponds")],
        "2026-09-01T00:00:00"
      )
    ]
    expect((await at("H1"))?.moved).toBe(false)
  })

  it("has a bill of its title that no hearing heard, as its issue's list does", async () => {
    const title = "An Act relative to pond safety"
    mockTitled = [
      bill("S99", `${title}.`, [
        line("Signed by the Governor, Chapter 9 of the Acts of 2026")
      ])
    ]
    expect(await at("H1")).toMatchObject({ billId: "S99", stage: "law" })
    // One with a hearing of its own that became law is a proposal of its own.
    mockTitled[0].actions.unshift("Hearing scheduled for 04/09/2025 from 1:00")
    expect(await at("H1")).toMatchObject({ billId: "H91", stage: "passedOne" })
  })

  it("has its Senate companion, heard on another day, and moves to it from study", async () => {
    mockHearing = agenda("H1")
    mockBills = [
      bill("H1", "An Act about ponds", [
        line("Hearing scheduled for 05/01/2025 from 1:00"),
        line("Accompanied a study order, see H70")
      ])
    ]
    mockTitled = [
      bill("S1", "An Act about ponds", [
        line("Hearing scheduled for 04/09/2025 from 1:00", "Joint")
      ])
    ]
    expect(await at("H1")).toMatchObject({
      billId: "S1",
      stage: "hearing",
      end: null,
      moved: true
    })
  })

  it("never sends a reader to a number MAPLE has no copy of", async () => {
    mockBills = mockBills.filter(b => b.id !== "H90" && b.id !== "H91")
    expect((await at("H1"))?.moved).toBe(false)
  })

  it("is followed by its first number and hearing, with every number it has", async () => {
    expect(threadRefOf((await at("H90"))!, "environment")).toEqual({
      court: 194,
      issueId: "environment",
      hearingId: 501,
      billId: "H1",
      title: "An Act relative to pond safety",
      billIds: ["H1", "H90", "H91"]
    })
  })
})
