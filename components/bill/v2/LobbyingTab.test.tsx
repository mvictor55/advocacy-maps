import "@testing-library/jest-dom"
import { fireEvent, render, screen } from "@testing-library/react"
import { Bill } from "components/db"
import { ActivityFiling, groupActivity } from "components/lobbying/activity"
import { BillLobbying } from "./billLobbying"
import { LobbyingTab, LOBBYING_FIRST } from "./LobbyingTab"
import { BillLayout, BillLayoutContext } from "./useBillUrlState"

jest.mock("next/router", () => ({
  useRouter: () => ({
    pathname: "/bills/[court]/[billId]",
    asPath: "/bills/194/H1234",
    query: { court: "194", billId: "H1234" }
  })
}))

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts && "count" in opts ? `${key}:${opts.count}` : key
  })
}))

let mockLobbying: BillLobbying = { status: "off" }
jest.mock("./billLobbying", () => ({
  useBillLobbying: () => mockLobbying
}))

const bill = { id: "H1234", court: 194 } as Bill

const filing: ActivityFiling = {
  registrantId: "r1",
  entityName: "Harbor Street Advisors",
  entityNameNorm: "harbor street advisors",
  clientName: "Org",
  clientNameNorm: "org",
  year: 2025,
  generalCourt: 194,
  billId: "H1234",
  activityTitle: "An Act relative to widgets",
  position: "Support",
  disclosureUrl: "https://sos.example/d1",
  periodEnd: "2025-06-30"
}

/** A bill so many organizations lobbied on: "Org 01", "Org 02", … */
function lobbiedBy(count: number): BillLobbying {
  const activity = groupActivity(
    Array.from({ length: count }, (_, i) => {
      const name = `Org ${String(i + 1).padStart(2, "0")}`
      return { ...filing, clientName: name, clientNameNorm: name.toLowerCase() }
    }),
    "client",
    {},
    {}
  )
  return {
    status: "ready",
    activity,
    organizations: count,
    coverage: { status: "full", latestYear: 2025 }
  }
}

const renderTab = (layout: BillLayout) =>
  render(
    <BillLayoutContext.Provider value={layout}>
      <LobbyingTab bill={bill} />
    </BillLayoutContext.Provider>
  )

const organizations = () =>
  screen.getAllByRole("link", { name: /^Org \d+$/ }).map(a => a.textContent)

/** What stays on the page however much of the table shows. */
function expectTheRest() {
  expect(screen.getByText("common:beta_feature")).toBeInTheDocument()
  expect(
    screen.getByRole("link", { name: "billPage:lobbying.explorer" })
  ).toHaveAttribute("href", "/lobbying/bills/194/H1234")
  expect(screen.getByText("billPage:lobbying.orgs:12")).toBeInTheDocument()
}

describe("LobbyingTab", () => {
  beforeEach(() => {
    mockLobbying = lobbiedBy(12)
  })

  it("on the long page, lists the first organizations with the whole table one tap away", () => {
    const scrolled: string[] = []
    const scrollIntoView = Element.prototype.scrollIntoView
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this.id)
    }
    try {
      render(
        <BillLayoutContext.Provider value="sections">
          <div id="section-lobbying">
            <LobbyingTab bill={bill} />
          </div>
        </BillLayoutContext.Provider>
      )
      expect(organizations()).toEqual([
        "Org 01",
        "Org 02",
        "Org 03",
        "Org 04",
        "Org 05"
      ])
      expect(organizations()).toHaveLength(LOBBYING_FIRST)
      expectTheRest()

      const showAll = screen.getByRole("button", {
        name: "billPage:lobbying.showAll:12"
      })
      expect(showAll).toHaveAttribute("aria-expanded", "false")
      fireEvent.click(showAll)

      // The whole table, as on wider screens.
      expect(organizations()).toHaveLength(12)
      expectTheRest()
      expect(scrolled).toEqual([])

      // And back to the first few, at the section's top.
      const showFirst = screen.getByRole("button", {
        name: "billPage:lobbying.showFirst:12"
      })
      expect(showFirst).toHaveAttribute("aria-expanded", "true")
      fireEvent.click(showFirst)
      expect(organizations()).toHaveLength(LOBBYING_FIRST)
      expect(scrolled).toEqual(["section-lobbying"])
    } finally {
      Element.prototype.scrollIntoView = scrollIntoView
    }
  })

  it("keeps the table's own pages once the whole table shows", () => {
    mockLobbying = lobbiedBy(30)
    renderTab("sections")
    expect(screen.queryByText(/of 30/)).not.toBeInTheDocument()
    fireEvent.click(
      screen.getByRole("button", { name: "billPage:lobbying.showAll:30" })
    )
    expect(organizations()).toHaveLength(25)
    expect(screen.getByText(/1–25 of 30/)).toBeInTheDocument()
  })

  it("shows a short table whole on the long page", () => {
    mockLobbying = lobbiedBy(LOBBYING_FIRST)
    renderTab("sections")
    expect(organizations()).toHaveLength(LOBBYING_FIRST)
    expect(
      screen.queryByRole("button", { name: /lobbying.showAll/ })
    ).not.toBeInTheDocument()
  })

  it("shows the whole table in its tab on wider screens", () => {
    renderTab("tabs")
    expect(organizations()).toHaveLength(12)
    expect(
      screen.queryByRole("button", { name: /lobbying.showAll/ })
    ).not.toBeInTheDocument()
    expectTheRest()
  })
})
