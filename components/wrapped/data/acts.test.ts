import type { ThreadBill } from "../../../functions/src/shared"
import type { SessionLaw } from "../types"
import { actsOf, ApiAct, buildLaws } from "./acts"

// Invented acts and bills.
const api = (over: Partial<ApiAct> & { bill?: string; court?: number }) => ({
  Year: 2025,
  ChapterNumber: "1",
  ApprovedDate: "Mar 03 2025",
  Title: "AN ACT RELATIVE TO WIDGETS ",
  OriginBill: {
    BillNumber: over.bill ?? "H1",
    GeneralCourtNumber: over.court ?? 194,
    Title: "An Act relative to widgets"
  },
  ...over
})

const bill = (id: string, lines: [string, string][]): ThreadBill => ({
  id,
  title: "An Act relative to widgets",
  actions: lines.map(l => l[1]),
  dates: lines.map(l => `${l[0]}T00:00:00`)
})

describe("actsOf", () => {
  it("leaves out acts of the session before", () => {
    const acts = actsOf(194, [
      api({ ChapterNumber: "400", ApprovedDate: "Jan 08 2025", court: 193 }),
      api({})
    ])
    expect(acts.map(a => a.chapter)).toEqual([1])
    expect(acts[0].approved).toBe("2025-03-03")
  })

  it("gives an act signed in January back to the year its number is from", () => {
    const acts = actsOf(194, [
      api({
        Year: 2026,
        ChapterNumber: "99",
        ApprovedDate: "Jun 10 2026",
        bill: "H9"
      }),
      api({
        Year: 2026,
        ChapterNumber: "99",
        ApprovedDate: "Jan 09 2026",
        bill: "H8"
      })
    ])
    expect(acts.map(a => [a.year, a.chapter, a.bill])).toEqual([
      [2025, 99, "H8"],
      [2026, 99, "H9"]
    ])
  })
})

describe("buildLaws", () => {
  const acts = actsOf(194, [api({ bill: "H4" })])
  const bills = new Map(
    [
      bill("H1", [["2025-01-20", "Accompanied a new draft, see H4"]]),
      bill("H4", [["2025-02-10", "New draft of H1"]])
    ].map(b => [b.id, b])
  )

  it("ties the bill to its earlier numbers and the day they begin", () => {
    const { laws, look } = buildLaws(acts, bills, { laws: [] })
    expect(laws[0]).toMatchObject({
      title: "An Act relative to widgets",
      bill: "H4",
      numbers: ["H4", "H1"],
      filed: "2025-01-20"
    })
    // Its title doesn't say what type of law it is.
    expect(look).toHaveLength(1)
  })

  it("asks a person to look at a title that may name someone", () => {
    const { look } = buildLaws(
      actsOf(194, [
        api({
          Title:
            "AN ACT ESTABLISHING A SICK LEAVE BANK FOR ADA EXAMPLE, AN EMPLOYEE OF THE TRIAL COURT"
        })
      ]),
      bills,
      { laws: [] }
    )
    expect(look.join()).toContain("names a private person")
  })

  it("keeps what a person decided, and a corrected date", () => {
    const before: SessionLaw = {
      year: 2025,
      chapter: 1,
      approved: "2025-03-03",
      type: "local",
      places: ["Testville"],
      title: "An Act relative to Widgets",
      bill: "H4",
      numbers: ["H4"],
      filed: "2025-02-10"
    }
    const { laws, look } = buildLaws(acts, bills, {
      laws: [before],
      corrections: { "2025-1": "2025-03-01" }
    })
    expect(laws[0]).toMatchObject({
      type: "local",
      places: ["Testville"],
      title: "An Act relative to Widgets",
      approved: "2025-03-01"
    })
    expect(look).toEqual([])
  })
})
