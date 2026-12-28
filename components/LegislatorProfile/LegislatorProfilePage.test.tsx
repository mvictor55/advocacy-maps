import "@testing-library/jest-dom"
import { render, screen, within } from "@testing-library/react"
import { MemberContent } from "components/db"

import { formatPhoneNumber } from "./LegislatorComponents"
import { LegislatorProfilePage } from "./LegislatorProfilePage"

jest.mock("next/router", () => ({
  useRouter: () => ({ asPath: "/legislators/194/RTE1", query: {} })
}))

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, values?: Record<string, string>) =>
      ({
        legislators: "Legislators",
        "navigation.home": "Home",
        room: `State House, Room ${values?.room}`
      }[key] ?? key)
  })
}))

// An invented member, as the page reads one from the session's list.
const member: MemberContent = {
  Name: "Rowan T. Ellery",
  GeneralCourtNumber: 194,
  LeadershipPosition: null,
  Branch: "House",
  MemberCode: "RTE1",
  District: "9th Hampden",
  Party: "Democrat",
  EmailAddress: "rowan.ellery@example.test",
  RoomNumber: "100",
  PhoneNumber: "5555550123",
  FaxNumber: null,
  Committees: [],
  SponsoredBills: [],
  CoSponsoredBills: []
}

jest.mock("components/db", () => ({
  useMember: () => ({ member, loading: false }),
  useDistrict: () => ({ district: undefined, loading: false }),
  useDistrictProfile: () => ({ districtProfile: undefined })
}))
jest.mock("components/db/membersFinance", () => ({
  useMembersFinance: () => ({ finance: undefined })
}))
jest.mock("components/auth", () => ({ useAuth: () => ({ user: null }) }))
// Every flag off, as in production, except where a test turns one on.
const mockFlags: { legislators?: boolean } = {}
jest.mock("components/featureFlags", () => ({ useFlags: () => mockFlags }))
jest.mock("components/shared/FollowButton", () => ({
  FollowUserButton: () => null
}))
jest.mock("./claim", () => ({ useLegislatorClaim: () => null }))
jest.mock("./ClaimStatus", () => ({
  ClaimMarker: () => null,
  ClaimPrompt: () => null
}))
jest.mock("./data/useLoadProfileRecord", () => ({
  useLoadProfileRecord: () => ({
    committees: { status: "loading" },
    hearings: { status: "loading" },
    votes: { status: "loading" }
  })
}))
// The tabs and the sidebar read the record themselves and have their own
// tests. The District tab's heading stands in for a tab's.
jest.mock("./LegislatorTabs", () => ({
  LegislatorTabs: () => <h2>{"9th Hampden District"}</h2>
}))
jest.mock("./LegislatorSidebar", () => ({ LegislatorSidebar: () => null }))

describe("formatPhoneNumber", () => {
  it("prints ten digits as one clean number, however they were stored", () => {
    expect(formatPhoneNumber("5555550123")).toBe("(555) 555-0123")
    expect(formatPhoneNumber("(555) 555-0123")).toBe("(555) 555-0123")
    expect(formatPhoneNumber("555-555-0123")).toBe("(555) 555-0123")
  })

  it("leaves a shorter number as far as it goes", () => {
    expect(formatPhoneNumber("")).toBe("")
    expect(formatPhoneNumber("555")).toBe("555")
    expect(formatPhoneNumber("55555")).toBe("(555) 55")
  })
})

describe("LegislatorProfilePage", () => {
  afterEach(() => {
    delete mockFlags.legislators
  })

  it("has the legislator's name as its one main heading", () => {
    render(<LegislatorProfilePage court={194} memberCode="RTE1" />)

    const headings = screen.getAllByRole("heading", { level: 1 })
    expect(headings).toHaveLength(1)
    expect(headings[0]).toHaveTextContent("Rowan T. Ellery")
    // The name still opens the legislator's page on the Legislature's site.
    expect(headings[0].closest("a")).toHaveAttribute(
      "href",
      "https://malegislature.gov/Legislators/Profile/RTE1"
    )
  })

  it("prints the phone number without stray spaces", () => {
    render(<LegislatorProfilePage court={194} memberCode="RTE1" />)

    expect(screen.getByText("(555) 555-0123")).toBeInTheDocument()
    expect(screen.getByText("State House, Room 100")).toBeInTheDocument()
  })

  it("ends the breadcrumb on the legislator's name", () => {
    render(<LegislatorProfilePage court={194} memberCode="RTE1" />)

    const trail = screen.getByRole("navigation")
    expect(within(trail).getByRole("link", { name: "Home" })).toHaveAttribute(
      "href",
      "/"
    )
    expect(within(trail).getByText("Rowan T. Ellery")).toHaveAttribute(
      "aria-current",
      "page"
    )
  })

  it("keeps the breadcrumb's Legislators as plain text while the legislators page is off", () => {
    render(<LegislatorProfilePage court={194} memberCode="RTE1" />)

    const trail = screen.getByRole("navigation")
    expect(within(trail).getByText("Legislators")).toBeInTheDocument()
    expect(within(trail).getAllByRole("link")).toHaveLength(1)
  })

  it("links the breadcrumb's Legislators to the legislators page where it is on", () => {
    mockFlags.legislators = true
    render(<LegislatorProfilePage court={194} memberCode="RTE1" />)

    const trail = screen.getByRole("navigation")
    expect(
      within(trail).getByRole("link", { name: "Legislators" })
    ).toHaveAttribute("href", "/legislators")
  })
})
