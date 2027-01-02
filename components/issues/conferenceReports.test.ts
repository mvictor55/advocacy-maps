import { readFileSync } from "fs"
import * as yaml from "js-yaml"
import { join } from "path"
import { LAWS_FROM_CONFERENCE } from "./conferenceReports.fixture"
import { everyNumber, listProposals } from "./proposals"
import { addProposals, ThreadBill } from "../../functions/src/shared"

jest.mock("../db/bills", () => ({}))
jest.mock("../db/common", () => ({}))
jest.mock("../db/ballotRecords", () => ({}))

const at = (id: number, billIds: string[]) => ({
  id,
  startsAt: id,
  committee: null,
  committeeCode: null,
  label: "",
  billIds
})
const byId = (bills: ThreadBill[]) => new Map(bills.map(b => [b.id, b]))

/** The bills of a law, each with those that have its text. */
const withText = async (bills: ThreadBill[]) => {
  const copies = bills.map(bill => ({ ...bill }))
  await addProposals(194, copies)
  return byId(copies)
}

const conference = (id: string) =>
  yaml.load(readFileSync(join("conferences", "194", `${id}.yaml`), "utf8")) as {
    status: string
    reportBillId?: string
    canonicalBillId: string
  }

describe("a law that a conference committee wrote", () => {
  it.each(LAWS_FROM_CONFERENCE.map(law => [law.id, law] as const))(
    "is listed once, under the number its conference page has (%s)",
    async (id, { hearings, bills }) => {
      const { status, reportBillId, canonicalBillId } = conference(id)
      const listed = listProposals(
        hearings.map((billIds, i) => at(i + 1, billIds)),
        await withText(bills)
      )
      expect(listed).toHaveLength(1)
      expect(status).toBe("enacted")
      expect(listed[0]).toMatchObject({ billId: reportBillId, stage: "law" })
      expect(everyNumber(listed[0])).toEqual(
        expect.arrayContaining([canonicalBillId, ...hearings.flat()])
      )
    }
  )

  it("is found from its report's record while the bill's own is behind", async () => {
    const [{ hearings, bills }] = LAWS_FROM_CONFERENCE
    const behind = bills.map(bill =>
      bill.id === "H4206"
        ? {
            ...bill,
            actions: bill.actions.filter(a => a !== "Reported by H5350")
          }
        : bill
    )
    expect(
      listProposals(
        hearings.map((billIds, i) => at(i + 1, billIds)),
        await withText(behind)
      )
    ).toMatchObject([{ billId: "H5350", stage: "law" }])
  })
})

describe("a bill that went into two", () => {
  const child = LAWS_FROM_CONFERENCE.find(law => law.id === "child-welfare")!
  const line = (id: string, title: string, actions: string[]) => ({
    id,
    title,
    actions,
    branches: actions.map(() => "House"),
    lastDate: "2025-10-01T00:00:00"
  })
  const rights = "An Act establishing a bill of rights for children"

  it("is folded under the law, and under the other", () => {
    // S107 went into the law, and H227, with the same text, into H4599, which
    // has the title of a bill the law took in and went no further.
    const bills = byId([
      ...child.bills,
      line("H259", "An Act relative to foster care", [
        "Accompanied a new draft, see H4599"
      ]),
      line("H4599", rights, ["New draft of H259"]),
      {
        ...line("S107", rights, ["Accompanied a new draft, see S2659"]),
        proposal: ["H227", "S107"]
      },
      {
        ...line("H227", rights, ["Accompanied a new draft, see H4599"]),
        proposal: ["H227", "S107"]
      }
    ])
    const listed = listProposals(
      [at(1, ["S107", "H227"]), at(2, ["H259"])],
      bills
    )
    expect(listed).toMatchObject([
      { billId: "H5629", stage: "law", hearings: [1] },
      {
        billId: "H4599",
        stage: "reported",
        hearings: [1, 2],
        joined: { replaced: 2, attached: 0 }
      }
    ])
    for (const { earlier } of listed)
      expect(earlier.map(before => before.id)).toContain("H227")
  })
})

describe("a bill with the title of another", () => {
  it("is no part of its proposal, whatever became of it", () => {
    const line = (id: string, actions: string[]) => ({
      id,
      title: "An Act about ponds",
      actions,
      branches: actions.map(() => "Senate")
    })
    const listed = listProposals(
      [at(1, ["H1"])],
      byId([
        line("H1", ["Bill reported favorably by committee"]),
        line("S9", ["Signed by the Governor, Chapter 7 of the Acts of 2026"])
      ]),
      { others: ["S9"] }
    )
    expect(listed.map(p => [p.id, p.numbers, p.stage])).toEqual([
      ["S9", ["S9"], "law"],
      ["H1", ["H1"], "reported"]
    ])
  })
})
