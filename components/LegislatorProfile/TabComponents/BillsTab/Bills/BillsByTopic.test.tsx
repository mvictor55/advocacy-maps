import React from "react"
import { fireEvent, render, screen } from "@testing-library/react"
import { MemberContent } from "components/db"
import { MemberBillSummary } from "functions/src/members/memberBillSummary"
import { BillsByTopic } from "./BillsByTopic"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: { count?: number }) =>
      options?.count === undefined ? key : `${key} ${options.count}`
  })
}))

// The hearings and their agendas come from the search index.
jest.mock("../../../data/loadHearingsHeard", () => ({
  loadHearingsHeard: jest.fn()
}))
const { loadHearingsHeard } = jest.requireMock(
  "../../../data/loadHearingsHeard"
)

describe("BillsByTopic", () => {
  const member = { Name: "Test Member" } as unknown as MemberContent

  const summary: MemberBillSummary = {
    schemaVersion: 2,
    all: { count: 3, topics: [] },
    sponsored: {
      count: 2,
      topics: [
        {
          topic: "Sponsored topic",
          count: 1,
          subtopics: [{ topic: "Sponsored subtopic", count: 1 }]
        },
        {
          topic: "Shared topic",
          count: 1,
          subtopics: [{ topic: "Shared subtopic", count: 1 }]
        }
      ]
    },
    cosponsored: {
      count: 2,
      topics: [
        {
          topic: "Shared topic",
          count: 1,
          subtopics: [{ topic: "Shared subtopic", count: 1 }]
        },
        {
          topic: "Cosponsored topic",
          count: 1,
          subtopics: [{ topic: "Cosponsored subtopic", count: 1 }]
        }
      ]
    },
    recentSponsoredBills: []
  }

  it("shows each bill group's own count, with all counting the unique union", () => {
    render(<BillsByTopic summary={summary} court={194} member={member} />)

    const buttons = screen.getAllByRole("button")

    expect(buttons.map(button => button.textContent)).toEqual([
      "2billsSponsored",
      "2cosponsored",
      "All3"
    ])
    // The tab opens on the bills the legislator filed.
    expect(buttons[0].getAttribute("aria-pressed")).toBe("true")
    expect(
      screen.getByText("profiles.billCount 2 • profiles.primarySponsor")
    ).toBeTruthy()

    fireEvent.click(buttons[2])
    expect(buttons[2].getAttribute("aria-pressed")).toBe("true")
    expect(screen.getByText("profiles.billCount 3 • All")).toBeTruthy()
  })

  it("opens on all bills for a legislator who filed none", () => {
    render(
      <BillsByTopic
        summary={{ ...summary, sponsored: { count: 0, topics: [] } }}
        court={194}
        member={member}
      />
    )

    expect(
      screen.getByRole("button", { name: /All/ }).getAttribute("aria-pressed")
    ).toBe("true")
  })

  it("renders only bills from the selected group and updates active button state", () => {
    render(<BillsByTopic summary={summary} court={194} member={member} />)

    fireEvent.click(screen.getByRole("button", { name: /cosponsored/ }))

    expect(
      screen
        .getByRole("button", { name: /cosponsored/ })
        .getAttribute("aria-pressed")
    ).toBe("true")
    expect(screen.getByText("Cosponsored topic")).toBeTruthy()
    expect(screen.getByText("Shared topic")).toBeTruthy()
    expect(screen.queryByText("Sponsored topic")).toBeNull()
    expect(
      screen.getByText("profiles.billCount 2 • profiles.coSponsor")
    ).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: /billsSponsored/ }))

    expect(
      screen.getByText("profiles.billCount 2 • profiles.primarySponsor")
    ).toBeTruthy()
    expect(screen.getByText("Sponsored topic")).toBeTruthy()
    expect(screen.queryByText("Cosponsored topic")).toBeNull()
  })

  describe("by issue", () => {
    // J11 is the Financial Services committee, J14 Education.
    const hearing = (
      id: number,
      committeeCode: string,
      label: string,
      billIds: string[]
    ) => ({ id, committee: "Joint Committee", committeeCode, label, billIds })
    const filer = {
      Name: "Test Member",
      SponsoredBills: ["H1", "H2"],
      CoSponsoredBills: ["H2", "H5", "H9"]
    } as unknown as MemberContent

    beforeEach(() => {
      loadHearingsHeard.mockResolvedValue({
        sorted: new Map(),
        hearings: [
          hearing(11, "J11", "Bank fees", ["H1", "H2"]),
          hearing(12, "J14", "School funding", ["H5"])
        ]
      })
    })

    it("lists the issues whose hearings heard the bills, each linked to its page", async () => {
      render(
        <BillsByTopic summary={summary} court={194} member={filer} byIssue />
      )
      // The tab opens on the bills they filed; this looks at all of them.
      fireEvent.click(screen.getByRole("button", { name: /All/ }))

      const insurance = await screen.findByRole("link", {
        name: "catalog.issues.insurance"
      })
      expect(insurance.getAttribute("href")).toBe("/issues/194/insurance")
      expect(
        screen
          .getByRole("link", { name: "catalog.issues.schools" })
          .getAttribute("href")
      ).toBe("/issues/194/schools")
      // The hearing that heard them is a way in to its own page.
      expect(
        screen.getByRole("link", { name: "Bank fees" }).getAttribute("href")
      ).toBe("/issues/194/insurance/11")
      // H9 has had no hearing under an issue.
      expect(screen.getByText(/profiles\.byIssue\.unplaced 1/)).toBeTruthy()
      expect(screen.getByText("profiles.byIssue.title")).toBeTruthy()
      expect(screen.queryByText("profiles.billsByTopic")).toBeNull()
    })

    it("follows the sponsored and cosponsored buttons", async () => {
      render(
        <BillsByTopic summary={summary} court={194} member={filer} byIssue />
      )
      // Opens on the bills they filed: Banking and insurance heard them, Schools did not.
      expect(
        await screen.findByRole("link", { name: "catalog.issues.insurance" })
      ).toBeTruthy()
      expect(
        screen.queryByRole("link", { name: "catalog.issues.schools" })
      ).toBeNull()

      fireEvent.click(screen.getByRole("button", { name: /cosponsored/ }))

      expect(
        await screen.findByRole("link", { name: "catalog.issues.schools" })
      ).toBeTruthy()
    })

    it("says so when the hearings can't be read", async () => {
      loadHearingsHeard.mockRejectedValue(new Error("offline"))
      render(
        <BillsByTopic summary={summary} court={194} member={filer} byIssue />
      )
      expect(await screen.findByText("profiles.byIssue.failed")).toBeTruthy()
    })
  })
})
