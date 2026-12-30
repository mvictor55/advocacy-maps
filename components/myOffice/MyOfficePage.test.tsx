import "@testing-library/jest-dom"
import { fireEvent, render, screen, within } from "@testing-library/react"

const mockAuth = {
  user: { uid: "u-1" } as { uid: string } | null,
  loading: false,
  claims: { role: "legislator" } as { role: string } | undefined
}
const mockChatFetch = jest.fn()
const mockChat = jest.fn((_props: object) => null)
const mockFind = jest.fn()
const mockPast = jest.fn()
const mockFiled = jest.fn(() => ["S10", "S200", "S30"])

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts?.returnObjects
        ? [`${key}.1`, `${key}.2`]
        : opts
        ? `${key} ${JSON.stringify(opts)}`
        : key
  })
}))
jest.mock("components/auth", () => ({ useAuth: () => mockAuth }))
jest.mock("components/chat/chatFetch", () => ({
  chatFetch: (...args: unknown[]) => mockChatFetch(...args)
}))
jest.mock("components/chat/ChatPage", () => ({
  ChatPage: (props: object) => mockChat(props)
}))
jest.mock("components/featureFlags", () => ({
  useFlags: () => ({ legislators: true })
}))
jest.mock("components/brief/BillBrief", () => ({
  BillBriefPanel: ({ billId, actions }: any) => (
    <div data-testid="brief">
      {billId}
      {actions}
    </div>
  )
}))
jest.mock("components/db", () => ({
  useMember: (_court: number, code?: string) => ({
    loading: false,
    member: code && {
      Name: "Ada Pond",
      Branch: "Senate",
      SponsoredBills: mockFiled()
    }
  })
}))
jest.mock("./findBills", () => ({
  RECENT: 2,
  findBills: (...args: unknown[]) => mockFind(...args),
  billsOf: async (_court: number, ids: string[]) =>
    ids.map(number => ({ number, title: `Title of ${number}` }))
}))
jest.mock("./readPastBills", () => ({
  pastSession: () => 194,
  readPastBills: (...args: unknown[]) => mockPast(...args)
}))

import { MyOfficePage } from "./MyOfficePage"
import type { OfficePlace } from "./places"

const page = (
  place: OfficePlace = { tab: "research", bill: null },
  about: string | null = null
) =>
  render(
    <MyOfficePage
      place={place}
      tabs={["research", "past-bills", "ask-maple"]}
      about={about}
    />
  )
const answer = (status: number, body: object = {}) =>
  mockChatFetch.mockResolvedValue({
    ok: status === 200,
    status,
    json: async () => body
  })

beforeEach(() => {
  jest.clearAllMocks()
  mockAuth.user = { uid: "u-1" }
  mockAuth.claims = { role: "legislator" }
  mockFiled.mockReturnValue(["S10", "S200", "S30"])
  answer(200, { memberCode: "ABC0" })
})

it("shows the office only once the server has said whose it is", async () => {
  page()
  expect(screen.queryByRole("navigation")).toBeNull()
  expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent(
    'title {"title":"Sen. Pond"}'
  )
  expect(mockChatFetch).toHaveBeenCalledWith("/api/my-office")
  const tabs = within(screen.getByRole("navigation", { name: "tabsLabel" }))
  expect(
    tabs
      .getAllByRole("link")
      .map(a => [a.getAttribute("href"), a.getAttribute("aria-current")])
  ).toEqual([
    ["/my-office/research", "page"],
    ["/my-office/past-bills", null],
    ["/my-office/ask-maple", null]
  ])
})

it.each([
  ["a resident", { role: "user" }],
  // The browser's copy of the role is not what decides.
  ["one whose browser says otherwise", { role: "legislator" }]
])("explains itself to %s, and shows no tabs", async (_who, claims) => {
  mockAuth.claims = claims
  answer(403)
  page()
  expect(await screen.findByText("closed.who")).toBeInTheDocument()
  expect(screen.getByText("closed.otherAccount")).toBeInTheDocument()
  expect(screen.getByRole("link", { name: "closed.find" })).toHaveAttribute(
    "href",
    "/legislators"
  )
  expect(screen.queryByRole("navigation")).toBeNull()
})

it("tells one still waiting for the office's answer so", async () => {
  mockAuth.claims = { role: "pendingLegislator" }
  answer(403)
  page()
  expect(await screen.findByText("closed.pending")).toBeInTheDocument()
  expect(screen.queryByText("closed.howTitle")).toBeNull()
})

it("offers anyone signed out a way to log in, and asks the server nothing", async () => {
  mockAuth.user = null
  page()
  expect(
    await screen.findByRole("link", { name: "closed.logIn" })
  ).toHaveAttribute("href", "/login?redirect=%2Fmy-office")
  expect(mockChatFetch).not.toHaveBeenCalled()
})

it("lists the member's newest bills, then what is searched for, theirs first", async () => {
  page()
  expect(await screen.findByText("Title of S200")).toBeInTheDocument()
  const listed = () =>
    screen
      .getAllByRole("link")
      .map(a => a.getAttribute("href"))
      .filter(href => /research\/\d/.test(href ?? ""))
  expect(listed()).toEqual([
    "/my-office/research/194/S200",
    "/my-office/research/194/S30"
  ])

  mockFind.mockResolvedValue([
    { number: "H7", title: "Rent now", primarySponsor: "Bo Lake" },
    { number: "S10", title: "Rent later" }
  ])
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "rent" } })
  expect(await screen.findByText("Rent now")).toBeInTheDocument()
  expect(mockFind).toHaveBeenCalledWith(194, "rent")
  expect(listed()).toEqual([
    "/my-office/research/194/S10",
    "/my-office/research/194/H7"
  ])
})

it("opens a brief in place, and a question about its bill", async () => {
  page({ tab: "research", bill: { court: 194, id: "H3121" } })
  expect(await screen.findByTestId("brief")).toHaveTextContent("H3121")
  expect(
    screen.getByRole("link", { name: "research.followUp" })
  ).toHaveAttribute("href", "/my-office/ask-maple/new?about=H3121")
})

it("has the site's own chat, at its own addresses, with the bill named", async () => {
  page({ tab: "ask-maple", thread: "new" }, "H3121")
  expect(await screen.findByText("ask.note")).toBeInTheDocument()
  expect(mockChat).toHaveBeenCalledWith({
    threadId: "new",
    base: "/my-office/ask-maple",
    draft: 'ask.about {"bill":"H.3121"}'
  })
})

describe("the Past bills tab", () => {
  const row = {
    title: "An Act on ponds",
    last: "2026-03-03T00:00:00",
    ended: { stage: "hearing", end: "study" },
    wentOnAs: null,
    alone: null,
    alsoNumbered: []
  }

  it("is not there for a member who filed nothing", async () => {
    mockFiled.mockReturnValue([])
    page()
    const tabs = within(
      await screen.findByRole("navigation", { name: "tabsLabel" })
    )
    expect(tabs.getAllByRole("link").map(a => a.textContent)).toEqual([
      "tabs.research",
      "tabs.ask-maple"
    ])
  })

  it("says how each bill ended, with its page and its brief", async () => {
    mockPast.mockResolvedValue({
      notLaw: [
        { ...row, id: "S10", alsoNumbered: ["S9"] },
        {
          ...row,
          id: "S30",
          ended: { stage: "passedOne", end: null },
          wentOnAs: { id: "S2900", sent: true, known: true }
        }
      ],
      lawAsAnother: []
    })
    page({ tab: "past-bills" })
    const [study, moved] = await screen.findAllByRole("listitem")
    expect(mockPast).toHaveBeenCalledWith(194, "S10 S200 S30")
    expect(study).toHaveTextContent("billStatus:stage.study")
    expect(study).toHaveTextContent("past.also")
    expect(moved).not.toHaveTextContent("past.also")
    expect(
      within(study)
        .getAllByRole("link")
        .map(a => a.getAttribute("href"))
    ).toEqual(["/bills/194/S10", "/my-office/research/194/S10"])
    expect(moved).toHaveTextContent("past.wentOn")
    expect(screen.queryByText("past.lawTitle")).toBeNull()
  })

  it("says so when the record can't be read", async () => {
    mockPast.mockRejectedValue(Error("down"))
    page({ tab: "past-bills" })
    expect(await screen.findByText("past.failed")).toBeInTheDocument()
  })
})
