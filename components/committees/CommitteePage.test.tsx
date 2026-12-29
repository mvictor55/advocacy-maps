import "@testing-library/jest-dom"
import { fireEvent, render, screen, within } from "@testing-library/react"
import i18next from "i18next"
import billPage from "public/locales/en/billPage.json"
import billStatus from "public/locales/en/billStatus.json"
import committees from "public/locales/en/committees.json"
import committeeWork from "public/locales/en/committeeWork.json"
import issues from "public/locales/en/issues.json"
import { CommitteePage } from "./CommitteePage"
import type { CommitteePageProps, ListedBill } from "./load"

const mockI18n = i18next.createInstance()
mockI18n.init({
  lng: "en",
  resources: {
    en: { billPage, billStatus, committees, committeeWork, issues }
  },
  interpolation: { escapeValue: false }
})
jest.mock("next-i18next", () => ({
  useTranslation: (ns: string | string[]) => ({
    t: mockI18n.getFixedT("en", ns as any),
    i18n: { language: "en" }
  })
}))
const mockReplace = jest.fn()
let mockQuery: Record<string, string> = {}
jest.mock("next/router", () => ({
  useRouter: () => ({
    query: mockQuery,
    isReady: true,
    pathname: "/committees/[court]/[code]",
    replace: mockReplace
  })
}))
let mockFlags: Record<string, boolean>
jest.mock("../featureFlags", () => ({
  flags: () => mockFlags,
  useFlags: () => mockFlags
}))
jest.mock("typesense", () => ({ SearchClient: jest.fn() }))
jest.mock("../hearing/hearing", () => ({
  fetchHearingData: jest.fn(),
  fetchTranscriptionData: jest.fn()
}))

// The session runs until January 5, 2027; the page changes when it is over.
const during = Date.parse("2026-10-01T12:00:00-04:00")
const after = Date.parse("2027-02-22T12:00:00-05:00")
const clock = jest.spyOn(Date, "now")
beforeEach(() => {
  clock.mockReturnValue(during)
  mockFlags = { issuePages: true, legislators: true, committeePages: true }
  mockQuery = {}
})
afterAll(() => clock.mockRestore())

const many = (count: number, word: string, from = 1): ListedBill[] =>
  Array.from({ length: count }, (_, i) => [
    `H${from + i}`,
    `${word} ${from + i}`,
    "advanced",
    i === 0 ? 2 : 0,
    "2026-03-18"
  ])

const hearing = (id: number, startsAt: string, over = {}) => ({
  id,
  startsAt: Date.parse(startsAt),
  name: `Pond hearing ${id}`,
  billCount: 3,
  joint: false,
  ...over
})

const housing: CommitteePageProps = {
  court: 194,
  code: "J28",
  name: "Joint Committee on Housing",
  kind: "Joint",
  description: "It shall consider all matters on ponds.",
  givesAddress: false,
  issue: "housing",
  readAt: "2026-09-30T13:00:00Z",
  people: {
    chairs: [
      { code: "MAB0", name: "Marisol A. Brandt", chamber: "Senate" },
      { code: "IOR1", name: "Imani Okafor-Reyes", chamber: "House" }
    ],
    members: [
      { code: "RTE1", name: "Rowan T. Ellery, Jr.", chamber: "House" },
      { code: "GON1", name: "Tomás Gómez", chamber: null }
    ]
  },
  before: many(12, "Dredging pond"),
  out: many(3, "Draining pond", 100),
  votes: {
    voters: ["Marisol A. Brandt", "Rowan T. Ellery, Jr."],
    votedOn: 2,
    votes: [
      {
        date: "2026-03-18",
        action: "Study",
        question: "Poll on ponds",
        bills: ["H100", "H101"],
        favorable: [0],
        adverse: [1],
        reserveRight: [],
        noVoteRecorded: []
      }
    ]
  },
  hearings: {
    upcoming: [hearing(9001, "2026-10-14T11:00:00-04:00")],
    past: [hearing(9000, "2026-02-03T10:00:00-05:00")]
  }
}

const show = (over: Partial<CommitteePageProps> = {}) =>
  render(<CommitteePage {...housing} {...over} />)
const part = (name: string) => within(screen.getByRole("region", { name }))
const link = (name: string | RegExp) => screen.getByRole("link", { name })

describe("CommitteePage", () => {
  it("says what the committee does, and links to its issue and official page", () => {
    show()
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Joint Committee on Housing"
    )
    expect(screen.getByText(committeeWork.J28)).toBeInTheDocument()
    expect(link("Go to the Housing page")).toHaveAttribute(
      "href",
      "/issues/194/housing"
    )
    expect(link("The committee's page on malegislature.gov")).toHaveAttribute(
      "href",
      "https://malegislature.gov/Committees/Detail/J28/194"
    )
  })

  it("does not name the issue page while it is off", () => {
    mockFlags.issuePages = false
    show()
    expect(screen.queryByText("See its bills by subject")).toBeNull()
  })

  it("shows the Legislature's words where MAPLE has none", () => {
    show({ code: "J99", issue: null })
    expect(
      screen.getByText(
        "In the Legislature's words: “It shall consider all matters on ponds.”"
      )
    ).toBeInTheDocument()
  })

  it("lists the chairs first, linked to their pages, and when it was read", () => {
    show()
    const members = part("Members")
    expect(
      members
        .getAllByRole("link")
        .map(a => [a.textContent?.trim(), a.getAttribute("href")])
    ).toEqual([
      ["Marisol A. Brandt", "/legislators/194/MAB0"],
      ["Imani Okafor-Reyes", "/legislators/194/IOR1"],
      ["Rowan T. Ellery, Jr.", "/legislators/194/RTE1"],
      // Not on the session's list of members, so no page here.
      ["Tomás Gómez", "https://malegislature.gov/Legislators/Profile/GON1"]
    ])
    expect(members.getByText("Senate chair")).toBeInTheDocument()
    expect(members.getByText("House chair")).toBeInTheDocument()
    expect(
      members.getByText(
        "MAPLE last read this list from the Legislature on September 30, 2026."
      )
    ).toBeInTheDocument()
  })

  it("says that members are not named yet, early in a session", () => {
    show({ people: { chairs: [], members: [] } })
    expect(
      part("Members").getByText(/has not named this committee's members yet/)
    ).toBeInTheDocument()
  })

  it("says which chair is not named", () => {
    const { chairs, members } = housing.people
    const { unmount } = show({ people: { chairs: [chairs[0]], members } })
    expect(part("Members").getByText(/names no House chair now/)).toBeVisible()
    unmount()
    show({ people: { chairs: [], members } })
    expect(part("Members").getByText(/names no chair yet/)).toBeVisible()
  })

  it("lists hearings coming up, with their notice, and the latest", () => {
    show()
    const hearings = part("Hearings")
    expect(
      hearings.getByRole("link", { name: "Pond hearing 9001" })
    ).toHaveAttribute("href", "/hearing/9001")
    expect(
      hearings.getByRole("link", {
        name: /Read the notice for Pond hearing 9001/
      })
    ).toHaveAttribute(
      "href",
      "https://malegislature.gov/Events/Hearings/Detail/9001"
    )
    expect(
      hearings.getByText("Wed, Oct 14, 2026, 11:00 AM · 3 bills")
    ).toBeInTheDocument()
    expect(hearings.getAllByRole("link", { name: /notice/ })).toHaveLength(1)
  })

  it("says plainly where there are no hearings, or they could not be read", () => {
    const { unmount } = show({ hearings: { upcoming: [], past: [] } })
    expect(
      part("Hearings").getByText(
        /No hearing is scheduled now\. MAPLE has no hearing/
      )
    ).toBeVisible()
    expect(
      part("How to testify").getByText("It has no hearing scheduled now.")
    ).toBeVisible()
    unmount()
    show({ hearings: null })
    expect(part("Hearings").getByText(/could not read/)).toBeVisible()
    expect(screen.queryByText("It has no hearing scheduled now.")).toBeNull()
  })

  it("lists the bills before it, then those it reported out, ten at first", () => {
    show()
    const bills = part("Bills")
    const rows = () => within(bills.getByRole("list")).getAllByRole("listitem")
    expect(rows()).toHaveLength(10)
    expect(rows()[0]).toHaveTextContent("Dredging pond 1")
    expect(rows()[0]).toHaveTextContent("H.1 · 2 testimonies on MAPLE")
    expect(rows()[0]).toHaveTextContent("Advanced by a committee")
    expect(rows()[1]).toHaveTextContent("No testimony on MAPLE yet")
    fireEvent.click(bills.getByRole("button", { name: "Show 2 more" }))
    expect(rows()).toHaveLength(12)
    fireEvent.click(bills.getByRole("button", { name: "Reported out 3" }))
    expect(rows()).toHaveLength(3)
  })

  it("says of a bill sent to study where its proposal is still alive", () => {
    show({
      before: [
        ["H1", "Pond H1", "study", 0, "2026-03-18", 0, "S1"],
        ["H2", "Pond H2", "study", 0, "2026-03-18"]
      ]
    })
    const rows = part("Bills").getAllByRole("listitem")
    expect(rows[0]).toHaveTextContent("Sent to study")
    expect(
      within(rows[0]).getByRole("link", { name: "Still alive as S.1" })
    ).toHaveAttribute("href", expect.stringContaining("S1"))
    expect(rows[1]).not.toHaveTextContent("Still alive")
  })

  it("counts co-signs apart from testimony, and either as something said", () => {
    const row = (id: string, testimony: number, cosigns?: number) =>
      [
        id,
        `Pond ${id}`,
        "advanced",
        testimony,
        "2026-03-18",
        ...(cosigns ? [cosigns] : [])
      ] as unknown as ListedBill
    show({ before: [row("H1", 3, 7), row("H2", 1, 1), row("H3", 0, 2)] })
    const rows = part("Bills").getAllByRole("listitem")
    expect(rows[0]).toHaveTextContent("3 testimonies on MAPLE, 7 co-signs")
    expect(rows[1]).toHaveTextContent("1 testimony on MAPLE, 1 co-sign")
    expect(rows[2]).toHaveTextContent("H.3 · 2 co-signs on MAPLE")
  })

  it("searches by word or number, and says where else it matches", () => {
    show()
    const bills = part("Bills")
    const box = bills.getByRole("searchbox", {
      name: "Search these bills by word or number"
    })
    fireEvent.change(box, { target: { value: "h.7" } })
    expect(bills.getByText("1 bill matches.")).toBeInTheDocument()
    expect(bills.getByRole("link")).toHaveAttribute("href", "/bills/194/H7")
    fireEvent.change(box, { target: { value: "draining" } })
    expect(bills.getByText("Nothing here matches.")).toBeInTheDocument()
    fireEvent.click(
      bills.getByRole("button", { name: "See 3 matches reported out" })
    )
    expect(bills.getAllByRole("link")).toHaveLength(3)
  })

  it("opens on what it has, or on the list its address names", () => {
    const { unmount } = show({ before: [] })
    expect(
      screen.getByRole("button", { name: "Reported out 3" })
    ).toHaveAttribute("aria-pressed", "true")
    unmount()
    mockQuery = { list: "out", find: "102" }
    show()
    expect(part("Bills").getByRole("link")).toHaveTextContent(
      "Draining pond 102"
    )
  })

  it("shows its votes and how each member voted", () => {
    show()
    const votes = part("How it has voted")
    expect(
      votes.getByText(
        "It has posted how its members voted on 2 of the 3 bills it reported out."
      )
    ).toBeInTheDocument()
    expect(votes.getByText("Recommended a study order")).toBeInTheDocument()
    expect(votes.getByText("The question: “Poll on ponds”")).toBeInTheDocument()
    expect(votes.getByRole("link", { name: "H.101" })).toHaveAttribute(
      "href",
      "/bills/194/H101"
    )
    expect(
      votes.getByText(
        "1 for the report, 1 against, 0 reserved their rights, 0 with no vote recorded"
      )
    ).toBeInTheDocument()
    expect(
      votes.getByText(/Voted against the committee's report/).parentElement
    ).toHaveTextContent("Rowan T. Ellery, Jr.")
  })

  it("says where no votes are posted", () => {
    const none = { votes: [], voters: [], votedOn: 0 }
    const { unmount } = show({ votes: none })
    expect(
      screen.getByText(/does not show how this committee's members voted/)
    ).toBeVisible()
    unmount()
    show({ votes: none, out: [] })
    expect(screen.getByText(/so there are no votes to show/)).toBeVisible()
  })

  it("states the rule on testimony for its chamber, with a link to it", () => {
    const { unmount } = show()
    const joint = part("How to testify")
    expect(joint.getByRole("link", { name: "Joint Rule 1B" })).toHaveAttribute(
      "href",
      "https://malegislature.gov/Laws/Rules/Joint"
    )
    expect(joint.getByRole("link", { name: "Joint Rule 1D" })).toBeVisible()
    unmount()
    show({ code: "S30", kind: "Senate", issue: null }).unmount()
    show({ code: "H34", kind: "House", issue: null, givesAddress: true })
    const house = part("How to testify")
    expect(house.getByRole("link", { name: "House Rule 17A" })).toBeVisible()
    expect(house.queryByText(/Joint Rule/)).toBeNull()
    expect(house.getByRole("link", { name: "Open that page" })).toHaveAttribute(
      "href",
      "https://malegislature.gov/Committees/Detail/H34/194/About"
    )
  })

  it("says that the House committee on Rules hears members alone", () => {
    show({ code: "H33", kind: "House", issue: null })
    const testify = part("How to testify")
    expect(testify.getByText(/only from members of the House/)).toBeVisible()
    expect(testify.getByRole("link", { name: "House Rule 7B" })).toBeVisible()
    expect(testify.queryByText(/House Rule 17A/)).toBeNull()
  })

  it("asks for nothing once the session is over", () => {
    clock.mockReturnValue(after)
    show()
    expect(
      screen.getByText("The 2025–2026 session ended January 5, 2027.")
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Not decided 12" })).toBeVisible()
    expect(screen.queryByText(/on MAPLE yet/)).toBeNull()
    const testify = part("How to testify")
    expect(testify.getByText(/can no longer change them/)).toBeVisible()
    expect(testify.queryByRole("link")).toBeNull()
  })
})
