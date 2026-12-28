import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import { Bill } from "components/db"
import { Provider } from "react-redux"
import configureStore from "redux-mock-store"
import { thunk } from "redux-thunk"
import { BillDetails } from "./BillDetails"

// The summary and the AI notice ask the window for its width.
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn()
  }))
})

const baseFlags = {
  notifications: false,
  billTracker: false,
  lobbyingTable: false,
  legislatorBrief: false,
  issuePages: false,
  issuesEverywhere: false
}
// Tests that turn a flag on set it here; it is put back after each test.
const mockFlags: Record<string, boolean> = { ...baseFlags }
jest.mock("components/featureFlags", () => ({
  useFlags: () => mockFlags
}))

jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
  // The AI notice's text is markup in the translation file.
  Trans: () => null
}))

// The trail reads the bill's thread from the database in the browser. A
// test that needs a thread sets it here, and one that needs the reading
// still under way says so; both are put back after each test.
let mockThread: { href: string; heard: string; issueKey: string } | null = null
let mockThreadRead = true
const mockUseThreadRead = jest.fn((_bill: unknown, enabled: boolean) => ({
  thread: enabled && mockThreadRead ? mockThread : null,
  read: enabled && mockThreadRead
}))
jest.mock("components/issues/PartOfThread", () => ({
  useThreadRead: (bill: unknown, enabled: boolean) =>
    mockUseThreadRead(bill, enabled),
  PartOfThread: ({ thread }: { thread?: { href: string } | null }) => (
    <p
      data-testid="part-of-thread"
      data-thread={thread === undefined ? "not given" : thread?.href ?? "none"}
    />
  )
}))

// The rest of the page reads the database, and is not what is tested here.
jest.mock("../publish", () => ({ TestimonyFormPanel: () => null }))
jest.mock("./BillTestimonies", () => ({ BillTestimonies: () => null }))
jest.mock("./BillTracker", () => ({ __esModule: true, default: () => null }))
jest.mock("./SponsorsAndCommittees", () => ({
  Committees: () => null,
  Hearing: () => null,
  Sponsors: () => null
}))
jest.mock("./Status", () => ({ Status: () => null }))
jest.mock("./TestimonyCounts", () => ({ TestimonyCounts: () => null }))
jest.mock("components/lobbying/LobbyingBillCard", () => ({
  LobbyingBillCard: () => null
}))
jest.mock("components/shared/FollowButton", () => ({
  FollowBillButton: () => null
}))
jest.mock("components/conference/ConferenceBanner", () => ({
  ConferenceBanner: () => null
}))
jest.mock("components/brief/BriefLink", () => ({ BriefLink: () => null }))

// A bill with an AI summary and two topic tags, with a committee under the
// Technology issue (J33); the names are made up.
const bill: Bill = {
  id: "H1234",
  court: 194,
  content: {
    BillNumber: "H1234",
    PrimarySponsor: { Name: "Robin Example", Id: "RXE1", Type: 1 },
    DocketNumber: "HD1234",
    Title: "An Act relative to widgets",
    DocumentText: "The text of the bill.",
    LegislationTypeName: "Bill",
    Pinslip: "By Representative Example",
    Cosponsors: [{ Type: 1, Id: "RXE1", Name: "Robin Example" }],
    GeneralCourtNumber: 194
  },
  cosponsorCount: 1,
  testimonyCount: 0,
  endorseCount: 0,
  opposeCount: 0,
  neutralCount: 0,
  history: [
    {
      Action: "Referred to the committee on widgets",
      Branch: "House",
      Date: "2025-02-27T00:00:00"
    }
  ],
  currentCommittee: { id: "J33", name: "Joint Committee on Widgets" },
  summary: "What the bill would do.",
  topics: [
    { category: "Commerce", topic: "Consumer protection" },
    { category: "Commerce", topic: "Marketing and advertising" }
  ]
} as Bill

// The same bill with a committee no issue takes in.
const noIssue: Bill = {
  ...bill,
  currentCommittee: { id: "H33", name: "House Committee on Ways and Means" }
}

const mockStore = configureStore([thunk])

function renderPage(of: Bill) {
  const store = mockStore({
    auth: { authenticated: false, user: null, claims: null },
    publish: { service: {}, showThankYou: false, bill: of }
  })
  return render(
    <Provider store={store}>
      <BillDetails bill={of} />
    </Provider>
  )
}

const tags = () =>
  screen.queryAllByRole("link", {
    name: /Consumer protection|Marketing and advertising/
  })

describe("the topic tags on the older bill page", () => {
  afterEach(() => {
    Object.assign(mockFlags, baseFlags)
    mockThread = null
    mockThreadRead = true
    mockUseThreadRead.mockClear()
  })

  it("are shown, as they were, with the flags off, and no thread is read", () => {
    renderPage(bill)
    expect(tags()).toHaveLength(2)
    // Each opens the bills on its topic in a new tab.
    expect(tags()[0]).toHaveAttribute("target", "_blank")
    expect(tags()[0].getAttribute("href")).toContain("/bills?")
    expect(screen.getByText("bill.smart_summary")).toBeInTheDocument()
    expect(screen.getByText("What the bill would do.")).toBeInTheDocument()
    expect(screen.queryByTestId("part-of-thread")).not.toBeInTheDocument()
    for (const [, enabled] of mockUseThreadRead.mock.calls)
      expect(enabled).toBe(false)
  })

  it("are shown where issue pages are on and the issues do not stand in for the tags", () => {
    mockFlags.issuePages = true
    renderPage(bill)
    expect(tags()).toHaveLength(2)
    expect(screen.getByText("bill.smart_summary")).toBeInTheDocument()
    // The trail is given the thread the page read.
    expect(screen.getByTestId("part-of-thread")).toHaveAttribute(
      "data-thread",
      "none"
    )
  })

  it("are left out where the issues stand in and the page names the bill's issue", () => {
    mockFlags.issuePages = true
    mockFlags.issuesEverywhere = true
    renderPage(bill)
    expect(screen.getByTestId("part-of-thread")).toBeInTheDocument()
    expect(tags()).toHaveLength(0)
    // The summary stays, under a title that names it alone.
    expect(screen.getByText("What the bill would do.")).toBeInTheDocument()
    expect(screen.getByText("bill.smart_summary_alone")).toBeInTheDocument()
    expect(screen.queryByText("bill.smart_summary")).not.toBeInTheDocument()
  })

  it("are left out where the issue comes from the bill's proposal", () => {
    mockFlags.issuePages = true
    mockFlags.issuesEverywhere = true
    mockThread = {
      href: "/issues/194/technology/5114/H78",
      heard: "H78",
      issueKey: "technology"
    }
    renderPage(noIssue)
    expect(tags()).toHaveLength(0)
    expect(screen.getByTestId("part-of-thread")).toHaveAttribute(
      "data-thread",
      "/issues/194/technology/5114/H78"
    )
  })

  it("stay on a bill with no issue, once its proposal has been looked for", () => {
    mockFlags.issuePages = true
    mockFlags.issuesEverywhere = true
    // Not while the proposal is still being read: it may bring an issue.
    mockThreadRead = false
    const first = renderPage(noIssue)
    expect(tags()).toHaveLength(0)
    first.unmount()

    mockThreadRead = true
    renderPage(noIssue)
    expect(tags()).toHaveLength(2)
    expect(screen.getByText("bill.smart_summary")).toBeInTheDocument()
  })
})
