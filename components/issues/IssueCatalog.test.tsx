import "@testing-library/jest-dom"
import { render, screen, within } from "@testing-library/react"
import { IndexedHearing, placeHearings } from "./catalog"
import { IssueCatalog, IssueOutline } from "./IssueCatalog"
import type { Proposal } from "./proposals"
import type { ProposalHit } from "./searchProposals"
import type { SubIssueMenuRead } from "./subIssues"
import { aProposal } from "./proposal.fixture"

/**
 * The list of issues and an issue's page as the 2025–2026 session ends, with
 * no later session known of: how the site stands from January 6, 2027 until
 * the next session is added. Which sessions there are is set here
 * (sessions.fixture.ts), so this reads the same after it is.
 */
jest.mock("../../functions/src/shared/constants", () =>
  require("./sessions.fixture").sessions({ next: false })
)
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
jest.mock("../auth", () => ({
  useAuth: () => ({ user: undefined, authenticated: false })
}))
jest.mock("../firebase", () => ({ firestore: {} }))
jest.mock("typesense", () => ({ SearchClient: jest.fn() }))
jest.mock("../hearing/hearing", () => ({
  fetchHearingData: jest.fn(),
  fetchTranscriptionData: jest.fn(),
  formatMilliseconds: () => "00:00",
  formatTotalSeconds: () => "0"
}))

// The session's last minute, and the first of the day after, in Boston.
const lastMinute = Date.parse("2027-01-05T23:59:59-05:00")
const nextDay = Date.parse("2027-01-06T00:00:00-05:00")
const clock = jest.spyOn(Date, "now")
afterAll(() => clock.mockRestore())

const rents: IndexedHearing = {
  id: 7,
  // Noon in Boston on May 12, 2025.
  startsAt: Date.UTC(2025, 4, 12, 16),
  committee: "Joint Committee on Housing",
  committeeCode: "J28",
  label: "Rents",
  billIds: ["H1"]
}
const catalog = placeHearings(194, [rents])
const housing = catalog.topics
  .flatMap(topic => topic.issues)
  .find(issue => issue.key === "housing")!
const proposal = aProposal({
  id: "H1",
  hearingId: 7,
  title: "An Act relative to rents",
  hearings: [7]
})
const outline = (
  <IssueOutline
    court={194}
    issue={housing}
    proposals={[proposal]}
    voices={null}
    subIssues={null}
  />
)

const ENDED = 'session.ended {"session":"2025–2026","date":"January 5, 2027"}'

describe("the list of issues as its session ends", () => {
  it("asks for a say until the session's last minute", () => {
    clock.mockReturnValue(lastMinute)
    const { container } = render(<IssueCatalog catalog={catalog} />)
    expect(screen.queryByRole("note")).not.toBeInTheDocument()
    expect(screen.getByText("catalog.lead")).toBeInTheDocument()
    // The only session with issue pages is not named in the address.
    expect(container.querySelector('input[name="session"]')).toBeNull()
    expect(
      screen.queryByRole("navigation", { name: "session.label" })
    ).not.toBeInTheDocument()
  })

  it("says the session is over from January 6, 2027", () => {
    clock.mockReturnValue(nextDay)
    render(<IssueCatalog catalog={catalog} />)
    const note = screen.getByRole("note")
    expect(note).toHaveTextContent(ENDED)
    expect(note).toHaveTextContent("session.ended_more")
    expect(screen.getByText("catalog.lead_over")).toBeInTheDocument()
    expect(screen.queryByText("catalog.lead")).not.toBeInTheDocument()
  })
})

describe("an issue's page as its session ends", () => {
  it("words what waits as waiting until the session's last minute", () => {
    clock.mockReturnValue(lastMinute)
    render(outline)
    expect(screen.queryByRole("note")).not.toBeInTheDocument()
    expect(screen.getByText("billStatus:waiting.heard")).toBeInTheDocument()
  })

  it("says the session is over from January 6, 2027, and offers nothing to follow", () => {
    clock.mockReturnValue(nextDay)
    render(outline)
    const note = screen.getByRole("note")
    expect(note).toHaveTextContent(ENDED)
    expect(note).toHaveTextContent("session.ended_more")
    expect(screen.queryByText("sub_issue.menu.follow")).not.toBeInTheDocument()
    // What was still waiting is worded as what it came to.
    expect(screen.getByText("billStatus:over.heard")).toBeInTheDocument()
    expect(
      screen.queryByText("billStatus:waiting.heard")
    ).not.toBeInTheDocument()
  })
})

describe("the parts of an issue", () => {
  const menu: SubIssueMenuRead = {
    entries: [
      { id: 5474, issue: "housing", name: "Rent", count: 1 },
      { id: 5419, issue: "housing", name: "Public housing", count: 0 }
    ],
    other: 2,
    unsorted: 0,
    chosen: 0,
    onePerson: 0,
    own: 2,
    related: [{ id: 5291, issue: "local-government", name: "Permits" }]
  }
  const page = (
    <IssueOutline
      court={194}
      issue={housing}
      proposals={[proposal, { ...proposal, id: "H2", billId: "H2" }]}
      voices={null}
      subIssues={menu}
    />
  )

  it("are one open list near the top, each with its proposals counted", () => {
    clock.mockReturnValue(lastMinute)
    render(page)
    const parts = within(
      screen.getByRole("region", { name: /sub_issue\.menu\.title/ })
    )
    expect(
      parts
        .getAllByRole("listitem")
        .map(item => [
          item.textContent,
          within(item).getByRole("link").getAttribute("href")
        ])
    ).toEqual([
      ['Rentsub_issue.count {"count":1}', "/issues/194/housing/5474"],
      ["Public housingsub_issue.none", "/issues/194/housing/5419"],
      [
        expect.stringMatching(/^sub_issue.other.name.*"count":2}$/),
        "/issues/194/housing/other"
      ]
    ])
    // Nothing is folded, and there is no second menu of the same parts.
    expect(screen.queryByRole("button", { expanded: false })).toBeNull()
    expect(
      screen.queryByRole("navigation", { name: "sub_issue.menu.title" })
    ).toBeNull()
    expect(parts.getByText("sub_issue.menu.follow")).toBeInTheDocument()
    // Three under them and two proposals: one is under two.
    expect(parts.getByText(/record\.counted_twice/)).toBeInTheDocument()
    expect(parts.getByRole("link", { name: "Permits" })).toHaveAttribute(
      "href",
      "/issues/194/local-government/5291"
    )
  })

  it("have the proposals a link away", () => {
    clock.mockReturnValue(lastMinute)
    const { container } = render(page)
    const link = screen.getByRole("link", {
      name: 'sub_issue.menu.to_proposals {"count":2}'
    })
    expect(
      container.querySelector(link.getAttribute("href")!)
    ).toContainElement(screen.getByRole("list", { name: "list.label" }))
  })
})

describe("the parts of an issue that shows the record", () => {
  it("are apart from what its committee heard whose sub-issues are others'", () => {
    clock.mockReturnValue(lastMinute)
    render(
      <IssueOutline
        court={194}
        issue={housing}
        proposals={[{ ...proposal, under: [{ issue: "housing", part: 5240 }] }]}
        voices={null}
        record={{}}
        subIssues={{
          entries: [{ id: 5458, issue: "taxes", name: "Property", count: 1 }],
          other: 0,
          unsorted: 0,
          chosen: 0,
          onePerson: 0,
          own: 1,
          related: [],
          elsewhere: [
            {
              issue: "housing",
              count: 3,
              parts: [{ part: 5240, name: "Affordable homes", count: 3 }]
            },
            { issue: "energy", count: 2, parts: [] },
            { issue: null, count: 1, parts: [] }
          ]
        }}
      />
    )
    const card = within(
      screen.getByRole("region", { name: /sub_issue\.menu\.title/ })
    )
    // Whose picks they are is said once, over the list.
    expect(card.queryByText(/record\.from/)).toBeNull()
    expect(screen.getAllByText(/record\.lead\.sub_issues/)).toHaveLength(1)
    const others = within(
      card.getByRole("group", { name: /record\.elsewhere/ })
    )
    expect(others.getByText(/record\.elsewhere_lead/)).toBeInTheDocument()
    expect(
      others
        .getAllByRole("link", { hidden: true })
        .map(a => a.getAttribute("href"))
    ).toEqual([
      "/issues/194/housing?sorted=housing#proposals",
      "/issues/194/housing?sorted=housing&part=5240#proposals",
      "/issues/194/housing?sorted=energy#proposals",
      "/issues/194/housing?sorted=many#proposals"
    ])
  })
})

describe("a search across the issues", () => {
  beforeEach(() => clock.mockReturnValue(lastMinute))

  const hit = (
    id: string,
    issueKey: ProposalHit["issueKeys"][number],
    named: boolean
  ): ProposalHit => ({
    proposal: { ...proposal, id, billId: id, numbers: [id] },
    issueKeys: [issueKey],
    named
  })
  const search = (q: string, hits: ProposalHit[]) =>
    render(
      <IssueCatalog
        catalog={catalog}
        search={{ q, hits, bills: [], more: false, failed: false }}
      />
    )
  const heading = () =>
    within(screen.getByRole("region", { name: /^search\./ })).getByRole(
      "heading",
      { level: 2 }
    )
  const rows = (label: string) =>
    within(screen.getByRole("list", { name: label }))
      .getAllByRole("listitem")
      .map(row => row.textContent)

  it("names the issue of each result", () => {
    search("rents", [
      hit("H1", "housing", true),
      hit("H2", "taxes", true),
      hit("H3", "courts", false)
    ])
    expect(rows("list.label")).toEqual([
      expect.stringContaining("catalog.issues.housing · H.1"),
      expect.stringContaining("catalog.issues.taxes · H.2")
    ])
    expect(rows("search.mentions_label")).toEqual([
      expect.stringContaining("catalog.issues.courts · H.3")
    ])
  })

  it("counts the titles that match, with what only summaries match folded under them", () => {
    search("rents", [hit("H1", "housing", true), hit("H3", "courts", false)])
    expect(heading()).toHaveTextContent('search.found {"count":1,"q":"rents"}')
    expect(screen.getByText('search.mentions {"count":1}').tagName).toBe(
      "SUMMARY"
    )
  })

  it("does not say nothing was found where only summaries match", () => {
    search("daycare", [hit("H1", "housing", false), hit("H3", "courts", false)])
    expect(heading()).toHaveTextContent(
      'search.mentioned {"count":2,"q":"daycare"}'
    )
    expect(screen.queryByText(/search\.found/)).not.toBeInTheDocument()
    expect(screen.getByText("search.mentioned_note")).toBeInTheDocument()
    // The list is the answer, so it is not folded away.
    expect(screen.queryByText(/search\.mentions /)).not.toBeInTheDocument()
    expect(rows("search.mentions_label")).toHaveLength(2)
  })

  it("says so where nothing was found at all", () => {
    search("zzz", [])
    expect(heading()).toHaveTextContent('search.found {"count":0,"q":"zzz"}')
  })

  it("names an issue the words, or words that mean the same, are in", () => {
    // Here an issue's name reads "catalog.issues.cannabis".
    const { unmount } = search("weed", [])
    expect(
      screen.getByRole("link", { name: "catalog.issues.cannabis" })
    ).toHaveAttribute("href", "/issues/194/cannabis")
    unmount()
    // A word inside an issue's name is not the issue's name.
    search("abis", [])
    expect(screen.queryByText("search.issues")).not.toBeInTheDocument()
  })
})
