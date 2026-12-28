import "@testing-library/jest-dom"
import { render, screen, within } from "@testing-library/react"
import { HearingThreads } from "./HearingThreads"
import type { HearingPageProps } from "./loadHearing"
import type { Proposal } from "./proposals"
import { shortTitle } from "./shortTitle"
import { catalogHref } from "./session"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key,
    i18n: { language: "en" }
  })
}))

jest.mock("next/router", () => ({
  useRouter: () => ({
    query: {},
    isReady: true,
    pathname: "/issues",
    replace: jest.fn()
  })
}))
jest.mock("typesense", () => ({ SearchClient: jest.fn() }))
jest.mock("../hearing/hearing", () => ({
  fetchHearingData: jest.fn(),
  fetchTranscriptionData: jest.fn(),
  formatMilliseconds: () => "00:00",
  formatTotalSeconds: () => "0"
}))

const ponds: Proposal = {
  id: "H10",
  hearingId: 1,
  billId: "S77",
  title: "An Act relative to pond safety",
  heardAs: [],
  numbers: ["H10", "S20", "S77"],
  heardCount: 2,
  hearings: [1],
  stage: "reported",
  end: null,
  local: false,
  last: "",
  testimony: 2,
  cosigns: 0
}

const menuItem = (id: number, label: string) => ({
  id,
  startsAt: Date.UTC(2025, 4, id, 16),
  committee: "Joint Committee on Ponds",
  committeeCode: "J21",
  label,
  billCount: 3
})

const page = (over: Partial<HearingPageProps> = {}): HearingPageProps => ({
  issue: { id: "environment", court: 194, name: null },
  hearing: {
    id: "hearing-1",
    eventId: 1,
    // Noon in Boston on May 12, 2025.
    startsAt: Date.UTC(2025, 4, 12, 16),
    committeeName: "Joint Committee on Ponds",
    transcripts: []
  },
  name: "Ponds and docks",
  menu: [
    menuItem(1, "Ponds and docks"),
    menuItem(2, "Rivers"),
    menuItem(3, "Late Files")
  ],
  proposals: [ponds],
  voices: [],
  billCount: 3,
  held: true,
  testimonyListed: true,
  ...over
})

// The follow button has its own tests; here it is a mark that it is there.
jest.mock("./FollowHearing", () => ({
  FollowHearing: ({
    hearing,
    heardCount,
    ended
  }: {
    hearing: { name: string; billIds: string[] }
    heardCount: number
    ended: boolean
  }) =>
    ended ? null : (
      <button type="button">
        {`follow ${hearing.name}: ${heardCount}, ${hearing.billIds.join(" ")}`}
      </button>
    )
}))

// The session runs until January 5, 2027; the pages change when it is over.
const during = Date.parse("2026-10-01T12:00:00-04:00")
const after = Date.parse("2027-02-22T12:00:00-05:00")
const clock = jest.spyOn(Date, "now")
beforeEach(() => clock.mockReturnValue(during))
afterAll(() => clock.mockRestore())

describe("HearingThreads", () => {
  it("names the hearing and links to each level above it", () => {
    render(<HearingThreads {...page()} />)
    expect(
      screen.getByRole("heading", { level: 1, name: "Ponds and docks" })
    ).toBeInTheDocument()
    const trail = within(
      screen.getByRole("navigation", { name: "trail.label" })
    )
    expect(
      trail.getAllByRole("link").map(link => link.getAttribute("href"))
    ).toEqual([
      catalogHref(194),
      catalogHref(194, { hash: "topic-climate" }),
      "/issues/194/environment"
    ])
  })

  it("says when its session is over, and asks for no testimony then", () => {
    const { unmount } = render(<HearingThreads {...page()} />)
    expect(screen.queryByRole("note")).not.toBeInTheDocument()
    expect(screen.getByText("hearing.your.body")).toBeInTheDocument()
    unmount()
    clock.mockReturnValue(after)
    render(<HearingThreads {...page()} />)
    expect(screen.getByRole("note")).toHaveTextContent("session.ended_more")
    expect(screen.getByText("hearing.your.over")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /^follow/ })).toBeNull()
  })

  it("changes as January 6, 2027 begins in Boston, and not a minute before", () => {
    clock.mockReturnValue(Date.parse("2027-01-05T23:59:59-05:00"))
    const { unmount } = render(<HearingThreads {...page()} />)
    expect(screen.queryByRole("note")).not.toBeInTheDocument()
    expect(screen.getByText("hearing.your.body")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /^follow/ })).toBeInTheDocument()
    unmount()
    clock.mockReturnValue(Date.parse("2027-01-06T00:00:00-05:00"))
    render(<HearingThreads {...page()} />)
    const note = screen.getByRole("note")
    expect(note).toHaveTextContent(/"date":"January 5, 2027"/)
    expect(note).toHaveTextContent("session.ended_more")
    expect(screen.getByText("hearing.your.over")).toBeInTheDocument()
    expect(screen.queryByText("hearing.your.body")).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /^follow/ })).toBeNull()
  })

  it("offers to follow all it heard, under every number that has now", () => {
    render(<HearingThreads {...page()} />)
    expect(
      screen.getByRole("button", { name: /^follow Ponds and docks: 3, / })
    ).toBeInTheDocument()
  })

  it("uses a written issue's name as written", () => {
    render(
      <HearingThreads
        {...page({
          issue: { id: "ponds", court: 194, name: "Pond Health" },
          menu: []
        })}
      />
    )
    expect(
      screen.getByRole("link", { name: /Pond Health/ })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("navigation", { name: "menu.label" })
    ).not.toBeInTheDocument()
  })

  it("lists its proposals, each opening its page, with where it stands", () => {
    render(<HearingThreads {...page()} />)
    const list = within(screen.getByRole("list", { name: "list.label" }))
    expect(list.getByRole("link", { name: "Pond safety" })).toHaveAttribute(
      "href",
      "/issues/194/environment/1/H10"
    )
    expect(list.getByText("billStatus:stage.advanced")).toBeInTheDocument()
    expect(list.getByText(/list\.combines \{"count":2\}/)).toBeInTheDocument()
  })

  it("marks its place among the issue's hearings, those with a subject first", () => {
    render(<HearingThreads {...page()} />)
    const menu = within(screen.getByRole("navigation", { name: "menu.label" }))
    const links = menu.getAllByRole("link")
    expect(links.map(link => link.getAttribute("href"))).toEqual([
      "/issues/194/environment",
      "/issues/194/environment/1",
      "/issues/194/environment/2",
      "/issues/194/environment/3"
    ])
    expect(
      links.filter(link => link.getAttribute("aria-current") === "page")
    ).toEqual([links[1]])
    expect(menu.getByText(/menu\.rest \{"count":1\}/)).toBeInTheDocument()
  })

  it("lists the testimony on MAPLE, and has no section where there is none", () => {
    const { unmount } = render(<HearingThreads {...page()} />)
    expect(
      screen.queryByRole("region", { name: "hearing.testimony.title" })
    ).not.toBeInTheDocument()
    unmount()
    render(
      <HearingThreads
        {...page({
          voices: [
            {
              id: "H10",
              title: "An Act relative to pond safety",
              testimony: [
                {
                  id: "t1",
                  author: "River Stone",
                  position: "endorse",
                  bills: ["H10", "S20"],
                  publishedAt: Date.UTC(2025, 5, 2, 16),
                  excerpt: "Ponds need lifeguards."
                }
              ]
            }
          ]
        })}
      />
    )
    const testimony = within(
      screen.getByRole("region", { name: "hearing.testimony.title" })
    )
    expect(testimony.getByText("River Stone")).toBeInTheDocument()
    expect(
      testimony.getByText(/hearing\.testimony\.filed_on.*H\.10, S\.20/)
    ).toBeInTheDocument()
    expect(
      testimony.getByRole("link", { name: "hearing.testimony.read" })
    ).toHaveAttribute("href", "/testimony/t1")
  })

  it("says so where the testimony could not be read", () => {
    render(<HearingThreads {...page({ testimonyListed: false })} />)
    expect(screen.getByText("hearing.testimony.unread")).toBeInTheDocument()
  })

  it("goes by its date where the committee gave the hearing no title", () => {
    for (const name of [null, "Bill No"]) {
      const { unmount } = render(<HearingThreads {...page({ name })} />)
      expect(
        screen.getByRole("heading", {
          level: 1,
          name: 'hearing.untitled {"date":"May 12, 2025"}'
        })
      ).toBeInTheDocument()
      unmount()
    }
  })
})

describe("shortTitle", () => {
  it("drops the stock words a title opens with, and keeps the rest", () => {
    expect(shortTitle("An Act relative to primary care for you")).toBe(
      "Primary care for you"
    )
    expect(shortTitle("An Act concerning pond safety")).toBe("Pond safety")
    expect(shortTitle("An Act related to the safety of ponds")).toBe(
      "The safety of ponds"
    )
    expect(shortTitle("An Act to protect ponds")).toBe("Protect ponds")
    expect(shortTitle("Resolve providing for a study of ponds")).toBe(
      "Resolve providing for a study of ponds"
    )
    expect(shortTitle("An Act relative to")).toBe("Relative to")
  })
})
