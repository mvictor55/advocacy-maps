import "@testing-library/jest-dom"
import { fireEvent, render, screen } from "@testing-library/react"
import { MemberContent } from "components/db"

import { LegislatorTabs } from "./LegislatorTabs"

const push = jest.fn().mockResolvedValue(true)
let mockRouter = {
  asPath: "/legislators/194/ABC1",
  isReady: true,
  push
}

jest.mock("next/router", () => ({
  useRouter: () => mockRouter
}))

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) =>
      ({
        "tabs.priorities": "Priorities",
        "tabs.bills": "Bills",
        "tabs.elections": "Elections",
        "tabs.finance": "Campaign Finance",
        "tabs.district": "District",
        "tabs.testimony": "Testimony",
        "tabs.votes": "Votes",
        "claim.lockedHint": "Available once claimed"
      }[key] ?? key)
  })
}))

const mockMember = {
  GeneralCourtNumber: 194,
  MemberCode: "ABC123"
} as MemberContent

jest.mock("./TabComponents/PrioritiesTab", () => ({
  PrioritiesTab: () => null
}))
jest.mock("./TabComponents/BillsTab", () => ({
  BillsTab: ({ member }: { member: MemberContent }) => (
    <div data-testid="bills-tab-content">{member.MemberCode}</div>
  )
}))
jest.mock("./TabComponents/ElectionsTab", () => ({
  ElectionsTab: () => null
}))
jest.mock("./TabComponents/FinanceTab", () => ({
  FinanceTab: () => null
}))
jest.mock("./TabComponents/DistrictTab", () => ({
  DistrictTab: () => null
}))
jest.mock("./TabComponents/TestimonyTab", () => ({
  TestimonyTab: () => <div data-testid="testimony-tab-content" />
}))
jest.mock("./TabComponents/VotesTab", () => ({
  VotesTab: () => null
}))

const renderTabs = (claimed?: boolean) =>
  render(
    <LegislatorTabs
      claimed={claimed}
      court={194}
      legislatorData={[]}
      legislatorId="legislator-id"
      member={mockMember}
      memberCode="ABC123"
      name="Test Legislator"
    />
  )

describe("LegislatorTabs", () => {
  beforeEach(() => {
    push.mockClear()
    mockRouter = {
      asPath: "/legislators/194/ABC1",
      isReady: true,
      push
    }
  })

  it("selects the tab from the URL hash after the router is ready", () => {
    mockRouter = {
      ...mockRouter,
      asPath: "/legislators/194/ABC1#district",
      isReady: false
    }
    const { rerender } = renderTabs()

    expect(screen.getByRole("tab", { name: "Bills" })).toHaveAttribute(
      "aria-selected",
      "true"
    )

    mockRouter = { ...mockRouter, isReady: true }
    rerender(
      <LegislatorTabs
        court={194}
        legislatorData={[]}
        legislatorId="legislator-id"
        member={mockMember}
        memberCode="ABC123"
        name="Test Legislator"
      />
    )

    expect(screen.getByRole("tab", { name: "District" })).toHaveAttribute(
      "aria-selected",
      "true"
    )
  })

  it.each([
    "/legislators/194/ABC1",
    "/legislators/194/ABC1#not-a-legislator-tab"
  ])("opens a claimed page on Priorities for %s", asPath => {
    mockRouter = { ...mockRouter, asPath }
    renderTabs(true)

    expect(screen.getByRole("tab", { name: "Priorities" })).toHaveAttribute(
      "aria-selected",
      "true"
    )
  })

  it.each([false, undefined])(
    "opens an unclaimed page on Bills (claimed: %s)",
    claimed => {
      renderTabs(claimed)

      expect(screen.getByRole("tab", { name: "Bills" })).toHaveAttribute(
        "aria-selected",
        "true"
      )
      expect(screen.getByTestId("bills-tab-content")).toBeInTheDocument()
      // Priorities is still a tab, and a link to it still opens it.
      expect(screen.getByRole("tab", { name: "Priorities" })).toBeEnabled()
    }
  )

  it("opens Priorities on an unclaimed page when the address asks for it", () => {
    mockRouter = { ...mockRouter, asPath: "/legislators/194/ABC1#priorities" }
    renderTabs(false)

    expect(screen.getByRole("tab", { name: "Priorities" })).toHaveAttribute(
      "aria-selected",
      "true"
    )
  })

  it("puts no stray class on the tab bar", () => {
    const { container } = renderTabs()

    expect(container.innerHTML).not.toContain("undefined")
  })

  it("adds the selected tab to the URL hash", () => {
    renderTabs()

    fireEvent.click(screen.getByRole("tab", { name: "Campaign Finance" }))

    expect(
      screen.getByRole("tab", { name: "Campaign Finance" })
    ).toHaveAttribute("aria-selected", "true")
    expect(push).toHaveBeenCalledWith(
      "/legislators/194/ABC1#finance",
      undefined,
      { shallow: true, scroll: false }
    )
  })

  it("updates the selected tab when browser history changes the hash", () => {
    mockRouter = {
      ...mockRouter,
      asPath: "/legislators/194/ABC1#district"
    }
    const { rerender } = renderTabs()

    expect(screen.getByRole("tab", { name: "District" })).toHaveAttribute(
      "aria-selected",
      "true"
    )

    mockRouter = { ...mockRouter, asPath: "/legislators/194/ABC1#bills" }
    rerender(
      <LegislatorTabs
        court={194}
        legislatorData={[]}
        legislatorId="legislator-id"
        member={mockMember}
        memberCode="ABC123"
        name="Test Legislator"
      />
    )

    expect(screen.getByRole("tab", { name: "Bills" })).toHaveAttribute(
      "aria-selected",
      "true"
    )
    expect(screen.getByTestId("bills-tab-content")).toHaveTextContent("ABC123")
  })

  it("leaves out the Elections tab until it has content", () => {
    mockRouter = { ...mockRouter, asPath: "/legislators/194/ABC1#elections" }
    renderTabs()

    expect(screen.queryByRole("tab", { name: "Elections" })).toBeNull()
    expect(screen.getByRole("tab", { name: "Bills" })).toHaveAttribute(
      "aria-selected",
      "true"
    )
  })

  it.each([false, undefined])(
    "grays out Testimony while the page is unclaimed (claimed: %s)",
    claimed => {
      mockRouter = { ...mockRouter, asPath: "/legislators/194/ABC1#testimony" }
      renderTabs(claimed)

      const testimony = screen.getByRole("tab", { name: "Testimony" })
      expect(testimony).toHaveAttribute("aria-disabled", "true")
      expect(testimony).toHaveAttribute("title", "Available once claimed")
      expect(screen.queryByTestId("testimony-tab-content")).toBeNull()
      // A link to the locked tab shows the tab the page opens on.
      expect(screen.getByRole("tab", { name: "Bills" })).toHaveAttribute(
        "aria-selected",
        "true"
      )

      fireEvent.click(testimony)
      expect(push).not.toHaveBeenCalled()
    }
  )

  it("opens Testimony on a claimed page", () => {
    renderTabs(true)

    const testimony = screen.getByRole("tab", { name: "Testimony" })
    expect(testimony).not.toHaveAttribute("aria-disabled", "true")
    fireEvent.click(testimony)

    expect(testimony).toHaveAttribute("aria-selected", "true")
    expect(screen.getByTestId("testimony-tab-content")).toBeInTheDocument()
    expect(push).toHaveBeenCalledWith(
      "/legislators/194/ABC1#testimony",
      undefined,
      { shallow: true, scroll: false }
    )
  })
})
