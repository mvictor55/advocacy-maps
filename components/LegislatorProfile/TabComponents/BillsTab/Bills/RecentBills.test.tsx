import React from "react"
import "@testing-library/jest-dom"
import { render, screen, within } from "@testing-library/react"
import { MemberContent } from "components/db"
import { RecentSponsoredBill } from "functions/src/members/memberBillSummary"
import { RecentBills } from "./RecentBills"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))

// The bills' histories, for the Status column.
const mockLoadBills = jest.fn()
jest.mock("components/LegislatorProfile/data/loadBills", () => ({
  loadBills: (...args: unknown[]) => mockLoadBills(...args)
}))

const makeBill = (id: string): RecentSponsoredBill => ({
  id,
  title: `Title ${id}`,
  topic: "Subtopic"
})

describe("RecentBills", () => {
  beforeEach(() => {
    mockLoadBills.mockReset().mockResolvedValue([])
  })

  it("renders the supplied recent bills and total sponsored bill count", () => {
    const bills = [
      makeBill("H1045"),
      makeBill("H1030"),
      makeBill("H1020"),
      makeBill("H1001")
    ]

    render(
      <RecentBills
        bills={bills}
        billCount={12}
        court={194}
        member={
          {
            MemberCode: "ABC123",
            GeneralCourtNumber: 194
          } as unknown as MemberContent
        }
      />
    )

    const rows = screen.getAllByRole("row").slice(1)
    expect(
      rows.map(row => within(row).getByText(/^H\.\d+$/).textContent)
    ).toEqual(["H.1045", "H.1030", "H.1020", "H.1001"])
    // Each bill links to its page on MAPLE.
    expect(
      within(rows[0]).getByRole("link", { name: "H.1045" })
    ).toHaveAttribute("href", "/bills/194/H1045")
    expect(
      screen.getByText("profiles.recentSponsoredBills.viewBills")
    ).toBeTruthy()
  })

  it("shows where each bill stands once its history is read", async () => {
    mockLoadBills.mockResolvedValue([
      {
        id: "H1045",
        history: [
          {
            Date: "2025-02-27T00:00:00",
            Branch: "House",
            Action: "Referred to the committee on Housing"
          }
        ]
      }
    ])

    render(
      <RecentBills
        bills={[makeBill("H1045"), makeBill("H1030")]}
        billCount={2}
        court={194}
        member={
          {
            MemberCode: "ABC123",
            GeneralCourtNumber: 194
          } as unknown as MemberContent
        }
      />
    )

    // One tracker, for the bill whose history came back.
    expect(await screen.findAllByRole("img")).toHaveLength(1)
    expect(screen.getByText("record.stage.referred")).toBeTruthy()
    expect(mockLoadBills).toHaveBeenCalledWith(194, ["H1045", "H1030"])
  })
})
