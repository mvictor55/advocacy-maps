import "@testing-library/jest-dom"
import { render, screen, within } from "@testing-library/react"
import { HearingThreads } from "./HearingThreads"
import type { HearingPageProps, ThreadView } from "./loadHearing"
import type { IssueBill } from "./types"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key,
    i18n: { language: "en" }
  })
}))

jest.mock("typesense", () => ({ SearchClient: jest.fn() }))
jest.mock("../hearing/hearing", () => ({
  fetchHearingData: jest.fn(),
  fetchTranscriptionData: jest.fn(),
  formatMilliseconds: () => "00:00",
  formatTotalSeconds: () => "0"
}))

const bill = (id: string, over: Partial<IssueBill> = {}): IssueBill => ({
  id,
  court: 194,
  title: `An Act about ${id}`,
  counts: { total: 0, endorse: 0, neutral: 0, oppose: 0 },
  latestAction: null,
  outcome: null,
  continuedIn: null,
  ...over
})

const ponds: ThreadView = {
  id: "H10",
  carriedBy: bill("S77", { title: "An Act about pond safety" }),
  heard: [bill("H10"), bill("S20")],
  later: [bill("S77", { title: "An Act about pond safety" })],
  links: [
    {
      kind: "lineage",
      from: "H10",
      to: "S77",
      action: "Accompanied a new draft, see S77"
    },
    { kind: "title", from: "S20", to: "H10" }
  ],
  stage: "reported",
  testimony: [
    {
      id: "t1",
      author: "River Stone",
      position: "endorse",
      bills: ["H10", "S20"],
      // Noon in Boston on June 2, 2025.
      publishedAt: Date.UTC(2025, 5, 2, 16),
      excerpt: "Ponds need lifeguards."
    }
  ],
  testimonyCount: 2
}

const docks: ThreadView = {
  id: "H30",
  carriedBy: bill("H30", { title: "An Act about docks" }),
  heard: [bill("H30", { title: "An Act about docks" })],
  later: [],
  links: [],
  stage: "hearing",
  testimony: [],
  testimonyCount: 0
}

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
  threads: [ponds, docks],
  billCount: 3,
  testimonyCount: 2,
  held: true,
  testimonyListed: true,
  ...over
})

describe("HearingThreads", () => {
  it("names the hearing and shows where it sits, each level a link", () => {
    render(<HearingThreads {...page()} />)
    expect(
      screen.getByRole("heading", { level: 1, name: "Ponds and docks" })
    ).toBeInTheDocument()
    const trail = within(
      screen.getByRole("navigation", { name: "trail.label" })
    )
    expect(
      trail.getAllByRole("link").map(link => link.getAttribute("href"))
    ).toEqual(["/issues", "/issues#topic-climate", "/issues/194/environment"])
    expect(trail.getByText("Ponds and docks")).toHaveAttribute(
      "aria-current",
      "page"
    )
  })

  it("uses a written issue's name as written", () => {
    render(
      <HearingThreads
        {...page({ issue: { id: "ponds", court: 194, name: "Pond Health" } })}
      />
    )
    expect(
      screen.getByRole("link", { name: /Pond Health/ })
    ).toBeInTheDocument()
  })

  it("shows a thread under the title of the bill that carries it", () => {
    render(<HearingThreads {...page()} />)
    const threads = screen.getByRole("list", { name: "hearing.joined_title" })
    expect(
      within(threads).getByRole("heading", { name: "An Act about pond safety" })
    ).toBeInTheDocument()
    expect(
      within(threads).getByRole("link", { name: /hearing\.carried_by.*S\.77/ })
    ).toHaveAttribute("href", "/bills/194/S77")
    expect(within(threads).getByText("hearing.heard_here")).toBeInTheDocument()
    expect(
      within(threads).getByText("hearing.later_numbers")
    ).toBeInTheDocument()
  })

  it("opens the testimony form for the bill that carries a thread", () => {
    render(<HearingThreads {...page()} />)
    const threads = screen.getByRole("list", { name: "hearing.joined_title" })
    expect(
      within(threads).getByRole("link", { name: /hearing\.write.*S\.77/ })
    ).toHaveAttribute("href", "/submit-testimony?billId=S77&court=194")
  })

  it("gives the reason for each link in a thread", () => {
    render(<HearingThreads {...page()} />)
    expect(
      screen.getByText(/hearing\.why_lineage.*Accompanied a new draft/)
    ).toBeInTheDocument()
    expect(screen.getByText(/hearing\.why_title/)).toBeInTheDocument()
  })

  it("lists a bill nothing joins on its own", () => {
    render(<HearingThreads {...page()} />)
    const alone = screen.getByRole("list", { name: "hearing.alone_title" })
    expect(
      within(alone).getByRole("heading", { name: "An Act about docks" })
    ).toBeInTheDocument()
    expect(within(alone).queryByText("hearing.why")).not.toBeInTheDocument()
  })

  it("leaves out the threads where a hearing has none", () => {
    render(<HearingThreads {...page({ threads: [docks], billCount: 1 })} />)
    expect(
      screen.queryByRole("list", { name: "hearing.joined_title" })
    ).not.toBeInTheDocument()
  })

  it("says how far each thread got, in words", () => {
    render(<HearingThreads {...page()} />)
    const overview = screen.getByRole("list", {
      name: "hearing.overview.title"
    })
    expect(within(overview).getAllByRole("listitem")).toHaveLength(1)
    expect(
      within(overview).getByRole("link", { name: "About pond safety" })
    ).toHaveAttribute("href", "#thread-H10")
    expect(
      within(overview).getByText("hearing.status.reported")
    ).toBeInTheDocument()
    // The bill heard on its own has no report, so it is counted, not listed.
    expect(
      screen.getByText('hearing.overview.rest {"count":1}')
    ).toBeInTheDocument()
  })

  it("says a thread was sent to study where every bill heard was", () => {
    const studied = {
      ...docks,
      heard: [bill("H30", { title: "An Act about docks", outcome: "study" })],
      later: [bill("H99")]
    }
    render(<HearingThreads {...page({ threads: [studied] })} />)
    expect(screen.getByText("hearing.status.study")).toBeInTheDocument()
  })

  it("lists a thread's testimony once, with every bill it was filed on", () => {
    render(<HearingThreads {...page()} />)
    const testimony = screen.getByRole("region", {
      name: "hearing.testimony.title"
    })
    expect(within(testimony).getByText("River Stone")).toBeInTheDocument()
    expect(
      within(testimony).getByText(/hearing\.testimony\.filed_on.*H\.10, S\.20/)
    ).toBeInTheDocument()
    expect(
      within(testimony).getByRole("link", { name: "hearing.testimony.read" })
    ).toHaveAttribute("href", "/testimony/t1")
  })

  it("says so where there is no testimony, or none could be read", () => {
    const quiet = { ...ponds, testimony: [] }
    const { unmount } = render(
      <HearingThreads {...page({ threads: [quiet] })} />
    )
    expect(screen.getByText("hearing.testimony.none")).toBeInTheDocument()
    unmount()
    render(
      <HearingThreads {...page({ threads: [quiet], testimonyListed: false })} />
    )
    expect(screen.getByText("hearing.testimony.unread")).toBeInTheDocument()
  })

  it("says so where the committee gave the hearing no title", () => {
    render(<HearingThreads {...page({ name: null })} />)
    expect(
      screen.getByRole("heading", { level: 1, name: "catalog.unnamed" })
    ).toBeInTheDocument()
  })
})
