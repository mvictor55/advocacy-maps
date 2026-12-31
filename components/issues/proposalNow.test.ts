import { readProposalNow, threadRefOf } from "./proposalNow"
import type { ThreadBill } from "../../functions/src/shared"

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
jest.mock("./histories", () => ({
  readWithLater: async () => new Map(mockBills.map(b => [b.id, b]))
}))

const at = (asked: string) => readProposalNow(194, asked)

describe("where a bill's proposal is now", () => {
  beforeEach(() => {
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

  it("is the bill that has it now, for every bill it has left", async () => {
    for (const asked of ["H1", "H90"])
      expect(await at(asked)).toMatchObject({
        id: asked,
        now: { id: "H91", stage: "passedOne" },
        last: "2026-03-01T00:00:00",
        moved: true,
        sameText: false
      })
  })

  it("has not moved on from the bill that has it", async () => {
    expect(await at("H91")).toMatchObject({ now: { id: "H91" }, moved: false })
    expect(await at("S7")).toMatchObject({ now: { id: "S7" }, moved: false })
  })

  it("is null for a bill MAPLE has no copy of", async () => {
    expect(await at("H5")).toBeNull()
  })

  describe("where another bill has the same text", () => {
    const proposal = ["H1", "S1"]
    const REFERRED = line("Referred to the committee on Ponds")
    const STUDY = line("Accompanied a study order, see H70")
    const pair = (
      house: ReturnType<typeof line>[],
      senate: ReturnType<typeof line>[]
    ) => {
      mockBills = [
        { ...bill("H1", "An Act about ponds", house), proposal },
        { ...bill("S1", "An Act about reeds", senate), proposal }
      ]
    }

    it("leaves the two level until one of them gets further", async () => {
      pair([REFERRED], [REFERRED])
      expect(await at("H1")).toMatchObject({ now: { id: "H1" }, moved: false })

      pair([REFERRED], [REFERRED, line("Bill reported favorably by committee")])
      expect(await at("H1")).toMatchObject({
        id: "H1",
        own: ["H1", "S1"],
        now: { id: "S1", stage: "reported" },
        moved: true,
        // The House bill never became the Senate's.
        sameText: true
      })
      expect(await at("S1")).toMatchObject({ now: { id: "S1" }, moved: false })
    })

    it("goes by the one still alive, for one sent to study", async () => {
      pair([REFERRED, STUDY], [REFERRED])
      expect(await at("H1")).toMatchObject({
        now: { id: "S1", end: null },
        moved: true
      })
    })

    it("says where each of them stands", async () => {
      pair([REFERRED, STUDY], [REFERRED])
      expect((await at("S1"))?.bills.map(b => [b.id, b.end])).toEqual([
        ["H1", "study"],
        ["S1", null]
      ])
    })
  })

  it("stays with the bill that became law, whatever came after", async () => {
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

  it("never sends a reader to a bill MAPLE has no copy of", async () => {
    mockBills = mockBills.filter(b => b.id !== "H90" && b.id !== "H91")
    expect((await at("H1"))?.moved).toBe(false)
  })

  it("is followed by its first bill, with every bill it went into", async () => {
    expect(threadRefOf((await at("H1"))!)).toEqual({
      court: 194,
      billId: "H1",
      title: "An Act about ponds",
      own: ["H1"],
      billIds: ["H1", "H90", "H91"]
    })
  })
})
