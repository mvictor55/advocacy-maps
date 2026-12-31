import {
  amendsManyLaws,
  bondBillByText,
  byTitle,
  moneyKindOf,
  omnibusOf,
  takenIn
} from "./loadMoneyBills"
import type { ThreadBill } from "../../functions/src/shared"

describe("moneyKindOf", () => {
  it("reads an appropriations bill and a bond bill by its title", () => {
    expect(
      moneyKindOf(
        "An Act making appropriations for the fiscal year 2026 to provide for supplementing certain existing appropriations and for certain other activities and projects"
      )
    ).toBe("appropriations")
    expect(
      moneyKindOf(
        "An Act making certain appropriations for fiscal year 2026 before final action on the General Appropriation Bill"
      )
    ).toBe("appropriations")
    expect(
      moneyKindOf(
        "An Act financing long-term improvements to municipal roads and bridges"
      )
    ).toBe("bonds")
    expect(
      moneyKindOf(
        "An Act providing for the terms of certain bonds for transportation purposes to be issued by the Commonwealth"
      )
    ).toBe("bonds")
  })

  it("leaves a bill that only mentions bonds or financing where it is", () => {
    for (const title of [
      "An Act relative to surety bonds",
      "An Act establishing a Massachusetts Baby Bonds program",
      "An Act authorizing the town of Nantucket to issue pension obligation bonds or notes",
      "An Act to preserve family and sibling bonds for children in foster care",
      "An Act relative to litigation financing",
      "An Act updating the public financing law",
      "FY2026 Supplemental Appropriations"
    ])
      expect(moneyKindOf(title)).toBeNull()
  })
})

describe("a bond bill found by its text", () => {
  // As H.5576, on economic development, has it.
  const BONDS =
    "To meet the expenditures necessary in carrying out section 2, the state treasurer shall, upon request of the governor, issue and sell bonds of the commonwealth in an amount to be specified by the governor from time to time but not exceeding, in the aggregate, $400,000,000."
  const sections = (count: number, text = "Said chapter is amended.") =>
    Array.from({ length: count }, (_, i) => `SECTION ${i + 1}. ${text}`).join(
      "\n"
    )

  it("needs both the bonds and the length", () => {
    expect(bondBillByText(`${sections(9)}\nSECTION 10. ${BONDS}`)).toBe(true)
    expect(bondBillByText(`${sections(8)}\nSECTION 9. ${BONDS}`)).toBe(false)
    expect(bondBillByText(sections(40))).toBe(false)
    expect(
      bondBillByText(
        `${sections(20)} The agency may issue and sell bonds of its own.`
      )
    ).toBe(false)
  })

  it("covers many subjects when it amends ten different chapters", () => {
    const amending = (chapters: string[]) =>
      chapters
        .map(
          (c, i) =>
            `SECTION ${
              i + 1
            }. Section 3 of chapter ${c} of the General Laws, as appearing in the 2024 Official Edition, is hereby amended by striking out the word "x".`
        )
        .join("\n")
    const ten = ["6A", "10", "21", "23A", "29", "40", "40A", "62", "63", "149"]
    expect(amendsManyLaws(amending(ten))).toBe(true)
    expect(amendsManyLaws(amending(ten.slice(1)))).toBe(false)
    expect(amendsManyLaws(amending([...Array(12)].map(() => "62")))).toBe(false)
  })
})

const bill = (
  id: string,
  actions: string[],
  lastDate = "2026-01-01T00:00:00"
): ThreadBill => ({ id, title: `An Act about ${id}`, actions, lastDate })

describe("takenIn and omnibusOf", () => {
  // Three heard bills go into a new draft, which is then reprinted under
  // another number; a fourth goes to a draft of its own.
  const bills = new Map(
    [
      bill("H1", ["Accompanied a new draft, see H90"]),
      bill("H2", ["Accompanied a new draft, see H90"]),
      bill("S3", ["Accompanied H90"]),
      bill("H90", ["Reprinted, as amended, see H95"], "2026-03-01T00:00:00"),
      bill("H95", ["H90, reprinted as amended"], "2026-04-01T00:00:00"),
      bill("H4", ["Accompanied a new draft, see H80"]),
      bill("H80", ["New draft of H4"]),
      bill("H5", ["Accompanied a study order, see H70"])
    ].map(b => [b.id, b])
  )
  const into = takenIn(["H1", "H2", "S3", "H4", "H5", "H1"], bills)

  it("finds the heard bills that lead to each later bill, and none through a study order", () => {
    expect([...into.get("H90")!].sort()).toEqual(["H1", "H2", "S3"])
    expect([...into.get("H95")!].sort()).toEqual(["H1", "H2", "S3"])
    expect([...into.get("H80")!]).toEqual(["H4"])
    expect(into.has("H70")).toBe(false)
  })

  it("lists a bill that took in enough, once, at the end of its line", () => {
    const heard = new Set(["H1", "H2", "S3", "H4", "H5"])
    const omnibus = omnibusOf(into, bills, heard, new Set(), 3)
    // H90 took the same three, and gave way to H95.
    expect(omnibus.map(b => [b.id, b.tookIn])).toEqual([["H95", 3]])
    expect(omnibus[0].fate).toMatchObject({ stage: "reported", went: [] })
    // Left out where it is already listed as a budget or bond bill.
    expect(omnibusOf(into, bills, heard, new Set(["H95"]), 3)).toEqual([])
  })

  it("does not list bills heard together as having taken each other in", () => {
    // Four heard bills the record ties to one another, and nothing later.
    const tied = new Map(
      [
        bill("H1", ["Accompanied by H2", "Accompanied by H3"]),
        bill("H2", ["Accompanied by H1", "Accompanied by S4"]),
        bill("H3", ["Accompanied by H1"]),
        bill("S4", ["Accompanied by H2"])
      ].map(b => [b.id, b])
    )
    const ids = ["H1", "H2", "H3", "S4"]
    expect(takenIn(ids, tied).get("H1")!.size).toBe(3)
    expect(
      omnibusOf(takenIn(ids, tied), tied, new Set(ids), new Set(), 3)
    ).toEqual([])
  })
})

describe("byTitle", () => {
  it("groups the versions of one bill, the latest first, and the largest group first", () => {
    const money = (id: string, title: string, last: string) => ({
      id,
      title,
      fate: { id, stage: "filed" as const, end: null, went: [] },
      tookIn: 0,
      last
    })
    expect(
      byTitle([
        money("H1", "An Act financing ponds", "2026-01-01"),
        money("H2", "An Act making appropriations for ponds.", "2026-02-01"),
        money("S3", "An Act making appropriations for ponds", "2026-03-01")
      ]).map(g => [g.title, g.bills.map(b => b.id)])
    ).toEqual([
      ["An Act making appropriations for ponds", ["S3", "H2"]],
      ["An Act financing ponds", ["H1"]]
    ])
  })
})
