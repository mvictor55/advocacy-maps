import { lineItemStatus } from "./MoneyBill"
import { moneyBillFor } from "./moneyBills"

describe("moneyBillFor", () => {
  it("reads the economic development conference's file", () => {
    const bill = moneyBillFor(194, "economic-development")
    expect(bill).not.toBeNull()
    expect(bill!.lineItems.length).toBeGreaterThan(0)
    // Each line item appears once.
    const ids = bill!.lineItems.map(i => i.id)
    expect(new Set(ids).size).toBe(ids.length)
    // A policy row's status says what its two columns show.
    for (const row of bill!.policyGroups.flatMap(g => g.rows)) {
      if (row.status === "houseOnly") expect(row.senate).toBeNull()
      if (row.status === "senateOnly") expect(row.house).toBeNull()
      if (row.status === "same" || row.status === "differs") {
        expect(row.house).not.toBeNull()
        expect(row.senate).not.toBeNull()
      }
    }
  })

  it("has nothing for a conference without a file", () => {
    expect(moneyBillFor(194, "student-learning-and-mental-health")).toBeNull()
    expect(moneyBillFor(193, "economic-development")).toBeNull()
  })
})

describe("lineItemStatus", () => {
  it("compares the two versions' amounts", () => {
    expect(lineItemStatus({ house: 5, senate: 5 })).toBe("same")
    expect(lineItemStatus({ house: 5, senate: 6 })).toBe("differs")
    expect(lineItemStatus({ house: 5, senate: null })).toBe("houseOnly")
    expect(lineItemStatus({ house: null, senate: 6 })).toBe("senateOnly")
  })
})
