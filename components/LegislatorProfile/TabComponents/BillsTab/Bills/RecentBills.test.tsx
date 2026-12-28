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

    // One tracker, for the bill whose history came back, its step named in
    // the one set of words every page uses (billStatus.json).
    expect(await screen.findAllByRole("img")).toHaveLength(1)
    expect(screen.getByText("billStatus:stage.inCommittee")).toBeTruthy()
    expect(mockLoadBills).toHaveBeenCalledWith(194, ["H1045", "H1030"])
  })

  it("says how far a bill got and what became of it as its own page does", async () => {
    const referred = {
      Date: "2025-02-27T00:00:00",
      Branch: "House",
      Action: "Referred to the committee on Housing"
    }
    const hearing = {
      Date: "2025-04-01T00:00:00",
      Branch: "Joint",
      Action: "Hearing scheduled for 04/09/2025 from 01:00 PM-05:00 PM in A-2"
    }
    mockLoadBills.mockResolvedValue([
      {
        id: "H1045",
        history: [
          referred,
          hearing,
          {
            Date: "2025-11-17T00:00:00",
            Branch: "House",
            Action: "Accompanied a new draft, see H4746"
          }
        ]
      },
      {
        id: "H1030",
        history: [
          referred,
          hearing,
          {
            Date: "2026-02-26T00:00:00",
            Branch: "House",
            Action: "Accompanied a study order, see H5149"
          }
        ]
      },
      {
        id: "H1020",
        content: { LegislationTypeName: "Order" },
        history: [
          { Date: "2026-03-09T00:00:00", Branch: "House", Action: "Adopted" }
        ]
      },
      {
        id: "H1001",
        content: { LegislationTypeName: "Amendment" },
        history: [
          { Date: "2026-07-23T00:00:00", Branch: "House", Action: "See H1045" }
        ]
      }
    ])

    render(
      <RecentBills
        bills={[
          makeBill("H1045"),
          makeBill("H1030"),
          makeBill("H1020"),
          makeBill("H1001")
        ]}
        billCount={4}
        court={194}
        member={
          {
            MemberCode: "ABC123",
            GeneralCourtNumber: 194
          } as unknown as MemberContent
        }
      />
    )

    // Both bills were heard; an order has no steps, and is adopted; nor has
    // an amendment, which is named for what it is.
    expect(await screen.findAllByRole("img")).toHaveLength(2)
    const rows = screen.getAllByRole("row").slice(1)
    expect(rows[0]).toHaveTextContent("billStatus:stage.heard")
    expect(rows[0]).toHaveTextContent("billStatus:named.continuesAs")
    expect(rows[1]).toHaveTextContent("billStatus:stage.heard")
    expect(rows[1]).toHaveTextContent("billStatus:stage.study · H.5149")
    expect(rows[2]).toHaveTextContent("billStatus:order.adopted")
    expect(rows[2]).not.toHaveTextContent("billStatus:stage.")
    expect(rows[3]).toHaveTextContent("billStatus:named.recordedAs")
    expect(rows[3]).not.toHaveTextContent("billStatus:stage.")
  })
})
