import type { ThreadBill } from "functions/src/shared"
import { howTheyEnded, pastSession } from "./readPastBills"

jest.mock("components/issues/histories", () => ({}))

const HEARD = "Hearing scheduled for 03/04/2025 from 10:00 AM-01:00 PM in A-1"
const FAVORABLE =
  "Bill reported favorably by committee and referred to the committee on House Ways and Means"
const bill = (
  id: string,
  title: string,
  actions: string[],
  lastDate = "2026-01-01T00:00:00"
): ThreadBill => ({
  id,
  title,
  actions,
  lastDate,
  branches: actions.map(() => (id[0] === "H" ? "House" : "Senate"))
})
const among = (...bills: ThreadBill[]) => new Map(bills.map(b => [b.id, b]))
/** The same bills, as ones with the same text. */
const sameText = (...bills: ThreadBill[]) =>
  bills.map(b => ({ ...b, proposal: bills.map(({ id }) => id) }))

it("leaves out a law, and puts what got furthest first", () => {
  const bills = among(
    bill("H1", "An Act on law", [HEARD, "Signed by the Governor, Chapter 9"]),
    bill("H2", "An Act on study", [HEARD, "Accompanied a study order, see H9"]),
    bill("H3", "An Act on waiting", [HEARD]),
    bill("H4", "An Act on passing", [HEARD, "Passed to be engrossed"]),
    bill("H5", "An Act on reports", [HEARD, FAVORABLE])
  )
  const { notLaw, lawAsAnother } = howTheyEnded(
    ["H1", "H2", "H3", "H4", "H5"],
    bills
  )
  expect(notLaw.map(b => [b.id, b.ended.stage, b.ended.end])).toEqual([
    ["H4", "passedOne", null],
    ["H5", "reported", null],
    ["H3", "hearing", null],
    ["H2", "hearing", "study"]
  ])
  expect(lawAsAnother).toEqual([])
})

it("says where a bill folded into another went, and doesn't call it dead", () => {
  const { notLaw } = howTheyEnded(
    ["H1"],
    among(
      bill("H1", "An Act on ponds", [HEARD, "Accompanied a new draft, see H7"]),
      bill("H7", "An Act on lakes", ["New draft of H1", FAVORABLE])
    )
  )
  expect(notLaw[0]).toMatchObject({
    ended: { stage: "reported", end: null },
    wentOnAs: { id: "H7", sent: true, known: true }
  })
})

it("keeps apart one that became law under another number", () => {
  const { notLaw, lawAsAnother } = howTheyEnded(
    ["H1"],
    among(
      bill("H1", "An Act on ponds", [HEARD, "Accompanied a new draft, see H7"]),
      bill("H7", "An Act on lakes", [
        "New draft of H1",
        "Signed by the Governor, Chapter 12 of the Acts of 2026"
      ])
    )
  )
  expect(notLaw).toEqual([])
  expect(lawAsAnother[0].wentOnAs).toMatchObject({ id: "H7" })
})

it("tells one with the same text that went further from a bill sent to study with it", () => {
  const STUDY = "Accompanied a study order, see H9"
  const own = bill("H1", "An Act on ponds", [HEARD, STUDY])
  const further = howTheyEnded(
    ["H1"],
    among(...sameText(own, bill("S1", "An Act on reeds", [HEARD, FAVORABLE])))
  ).notLaw[0]
  expect(further).toMatchObject({
    wentOnAs: { id: "S1", sent: false },
    alone: { end: "study" },
    ended: { stage: "reported", end: null }
  })
  const both = howTheyEnded(
    ["H1"],
    among(
      ...sameText(
        own,
        bill("S1", "An Act on ponds", [HEARD, STUDY], "2026-05-01")
      )
    )
  ).notLaw[0]
  expect(both).toMatchObject({ wentOnAs: null, ended: { end: "study" } })
})

it("names a number MAPLE has no copy of", () => {
  const { notLaw } = howTheyEnded(
    ["H1"],
    among(bill("H1", "An Act on ponds", [HEARD, "Accompanied S43"]))
  )
  expect(notLaw[0].wentOnAs).toEqual({ id: "S43", sent: true, known: false })
})

describe("a proposal the member filed under more than one number", () => {
  const rows = (...bills: ThreadBill[]) =>
    howTheyEnded(
      bills.map(b => b.id),
      among(...bills)
    ).notLaw.map(b => [b.id, b.alsoNumbered])

  it("is listed once, under the last, when a new draft took its place", () => {
    expect(
      rows(
        bill("S1", "An Act on ponds", [HEARD, "New draft substituted, see S7"]),
        bill("S7", "An Act on lakes", ["New draft of S1", "New draft, see S9"]),
        bill("S9", "An Act on lakes", ["New draft of S7", FAVORABLE])
      )
    ).toEqual([["S9", ["S1", "S7"]]])
  })

  it("is listed once when the two have the same text", () => {
    expect(
      rows(
        ...sameText(
          bill("H1", "An Act on ponds", [HEARD, "Accompanied H2"]),
          bill("H2", "An Act on lakes", [HEARD, "Accompanied by H1", FAVORABLE])
        )
      )
    ).toEqual([["H2", ["H1"]]])
  })

  it("stays two where two different bills were taken up together", () => {
    expect(
      rows(
        bill("H1", "An Act on ponds", [HEARD, "Accompanied H2"]),
        bill("H2", "An Act on ponds", [HEARD, "Accompanied by H1", FAVORABLE])
      )
    ).toEqual([
      ["H1", []],
      ["H2", []]
    ])
  })
})

it("is about the newest session that is over, or the one now closing", () => {
  const during = Date.parse("2026-12-29")
  const after = Date.parse("2027-03-01")
  expect(pastSession([194], during)).toBe(194)
  expect(pastSession([195, 194], during)).toBe(194)
  expect(pastSession([195, 194], after)).toBe(194)
})
