import { readFileSync } from "fs"
import * as yaml from "js-yaml"
import { join } from "path"
import { LAWS_FROM_CONFERENCE } from "./conferenceReports.fixture"
import { withListed } from "./loadHearing"
import { listProposals } from "./proposals"
import { deriveThreads, ThreadBill } from "./threads"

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

const conference = (id: string) =>
  yaml.load(readFileSync(join("conferences", "194", `${id}.yaml`), "utf8")) as {
    status: string
    reportBillId?: string
    canonicalBillId: string
  }

describe("a law that a conference committee wrote", () => {
  it.each(LAWS_FROM_CONFERENCE.map(law => [law.id, law] as const))(
    "is one proposal, under the number its conference page has (%s)",
    (id, { hearings, bills }) => {
      const { status, reportBillId, canonicalBillId } = conference(id)
      const listed = listProposals(
        hearings.map((billIds, i) => at(i + 1, billIds)),
        byId(bills)
      )
      expect(listed).toHaveLength(1)
      expect(status).toBe("enacted")
      expect(listed[0]).toMatchObject({ billId: reportBillId, stage: "law" })
      expect(listed[0].numbers).toEqual(
        expect.arrayContaining([canonicalBillId, ...hearings.flat()])
      )
    }
  )

  it("is found from its report's record while the bill's own is behind", () => {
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
        byId(behind)
      )
    ).toMatchObject([{ billId: "H5350", stage: "law" }])
  })
})

describe("bills heard apart from the rest of their proposal", () => {
  const child = LAWS_FROM_CONFERENCE.find(law => law.id === "child-welfare")!
  const line = (id: string, title: string, actions: string[]) => ({
    id,
    title,
    actions,
    branches: actions.map(() => "House"),
    lastDate: "2025-10-01T00:00:00"
  })
  const rights = "An Act establishing a bill of rights for children"

  it("are no second proposal beside the law they are part of", () => {
    // H259 was redrafted as H4599, whose title is that of a bill the law
    // took in, and which went no further by itself.
    const bills = byId([
      ...child.bills,
      line("H259", "An Act relative to foster care", [
        "Accompanied a new draft, see H4599"
      ]),
      line("H4599", rights, ["New draft of H259"]),
      line("S107", rights, ["Accompanied a new draft, see S2659"]),
      line("H227", rights, ["Accompanied a new draft, see H4599"])
    ])
    const listed = listProposals(
      [at(1, ["S107", "H227"]), at(2, ["H259"])],
      bills
    )
    expect(listed).toMatchObject([
      { billId: "H5629", stage: "law", hearings: [1, 2], heardCount: 3 }
    ])
  })
})

describe("a proposal with a number the record does not lead to", () => {
  const line = (id: string, title: string, lines: [string, string][]) => ({
    id,
    title,
    actions: lines.map(([, action]) => action),
    branches: lines.map(([branch]) => branch)
  })
  const heard = line("H1", "An Act about ponds", [
    ["House", "Bill reported favorably by committee"]
  ])
  const law = line("S9", "An Act about ponds", [
    ["Senate", "Passed to be engrossed"],
    ["Executive", "Signed by the Governor, Chapter 7 of the Acts of 2026"]
  ])
  const waiting = line("S8", "An Act about ponds", [
    ["Senate", "Referred to the committee on Ponds"]
  ])

  it("is as far along as the furthest of its numbers, which carries it", () => {
    const [proposal, ...others] = listProposals(
      [at(1, ["H1"])],
      byId([heard, law, waiting]),
      { inCommittee: ["S8", "S9"] }
    )
    expect(others).toEqual([])
    expect(proposal).toMatchObject({ id: "H1", billId: "S9", stage: "law" })
    expect(proposal.numbers).toEqual(["H1", "S8", "S9"])
  })

  it("stays with the bill that carried it where the others got no further", () => {
    expect(
      listProposals([at(1, ["H1"])], byId([heard, waiting]), {
        inCommittee: ["S8"]
      })
    ).toMatchObject([{ billId: "H1", stage: "reported" }])
  })

  it("has the same numbers on its own page", () => {
    const bills = byId([heard, law])
    const [thread] = deriveThreads([heard])
    expect(thread).toMatchObject({ later: [], carriedBy: "H1" })
    const as = { id: "H1", numbers: ["H1", "S9"], billId: "S9" }
    expect(withListed(thread, as, bills)).toMatchObject({
      heard: ["H1"],
      later: ["S9"],
      carriedBy: "S9",
      links: [{ kind: "title", from: "H1", to: "S9" }]
    })
    // Another proposal of the hearing is left alone.
    expect(withListed(thread, { ...as, id: "H2" }, bills)).toBe(thread)
  })
})
