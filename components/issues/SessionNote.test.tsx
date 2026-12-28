import "@testing-library/jest-dom"
import { render, screen, within } from "@testing-library/react"
import { placeHearings } from "./catalog"
import { IssueCatalog, IssueOutline } from "./IssueCatalog"
import { SessionNote } from "./SessionNote"

/**
 * What the pages say once the 2027–2028 session is added to what MAPLE knows
 * of, and until that session has bills. The session is added here only
 * (sessions.fixture.ts).
 */
jest.mock("../../functions/src/shared/constants", () =>
  require("./sessions.fixture").sessions({ next: true })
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

// The 2025–2026 session runs until January 5, 2027.
const before = Date.parse("2026-12-28T12:00:00-05:00")
const after = Date.parse("2027-01-20T12:00:00-05:00")
const clock = jest.spyOn(Date, "now")
beforeEach(() => clock.mockReturnValue(after))
afterAll(() => clock.mockRestore())

const LAST = '{"session":"2025–2026","date":"January 5, 2027"}'
const AWAITED = 'session.awaited {"session":"2027–2028","shown":"2025–2026"}'

/** A session's list of issues, with no hearings held. */
const catalog = (court: number) => placeHearings(court, [])
const insurance = (court: number) =>
  catalog(court)
    .topics.flatMap(topic => topic.issues)
    .find(issue => issue.key === "insurance")!

describe("the list of issues, while the new session's bills are awaited", () => {
  it("says it is last session's, why it is shown, and where to follow", () => {
    render(<IssueCatalog catalog={catalog(194)} awaited={195} />)
    const note = screen.getByRole("note")
    expect(note).toHaveTextContent(`session.last ${LAST}`)
    expect(note).toHaveTextContent("session.ended_more")
    expect(note).toHaveTextContent(AWAITED)
    expect(
      within(note).getByRole("link", {
        name: 'session.follow_all {"session":"2027–2028"}'
      })
    ).toHaveAttribute("href", "/issues?session=195")
    // The page is last session's throughout.
    expect(
      screen.getByText('catalog.eyebrow {"session":"2025–2026"}')
    ).toBeInTheDocument()
    expect(screen.getByText("catalog.lead_over")).toBeInTheDocument()
  })

  it("offers both sessions, and keeps a search in the session shown", () => {
    const { container } = render(
      <IssueCatalog catalog={catalog(194)} awaited={195} />
    )
    const sessions = within(
      screen.getByRole("navigation", { name: "session.label" })
    )
    expect(sessions.getByRole("link", { name: "2027–2028" })).toHaveAttribute(
      "href",
      "/issues?session=195"
    )
    expect(sessions.getByText("2025–2026")).toHaveAttribute(
      "aria-current",
      "true"
    )
    expect(container.querySelector('input[name="session"]')).toHaveValue("194")
    // Its issues open in the session shown.
    expect(
      screen.getByRole("link", { name: /catalog\.issues\.insurance/ })
    ).toHaveAttribute("href", "/issues/194/insurance")
  })

  it("says so before the old session has ended, too", () => {
    clock.mockReturnValue(before)
    render(<IssueCatalog catalog={catalog(194)} awaited={195} />)
    const note = screen.getByRole("note")
    expect(note).toHaveTextContent(
      'session.ending {"session":"2025–2026","date":"January 5, 2027","next":"2027–2028"}'
    )
    expect(note).not.toHaveTextContent("session.ended_more")
    expect(note).toHaveTextContent(AWAITED)
    expect(within(note).getByRole("link")).toHaveAttribute(
      "href",
      "/issues?session=195"
    )
  })

  it("says on the new session's own list that its bills are to come", () => {
    const { container } = render(
      <IssueCatalog catalog={catalog(195)} awaited={195} />
    )
    const note = screen.getByRole("note")
    expect(note).toHaveTextContent('session.new {"session":"2027–2028"}')
    expect(note).toHaveTextContent("session.new_more")
    expect(
      within(note).getByRole("link", {
        name: 'session.see {"session":"2025–2026"}'
      })
    ).toHaveAttribute("href", "/issues?session=194")
    expect(container.querySelector('input[name="session"]')).toHaveValue("195")
  })
})

describe("the list of issues, once the new session has bills", () => {
  it("says nothing on the new session's list", () => {
    render(<IssueCatalog catalog={catalog(195)} />)
    expect(screen.queryByRole("note")).not.toBeInTheDocument()
    expect(screen.getByText("catalog.lead")).toBeInTheDocument()
  })

  it("still says last session's is last session's, with nothing awaited", () => {
    render(<IssueCatalog catalog={catalog(194)} />)
    const note = screen.getByRole("note")
    expect(note).toHaveTextContent(`session.last ${LAST}`)
    expect(note).not.toHaveTextContent("session.awaited")
    expect(within(note).getByRole("link")).toHaveAttribute(
      "href",
      "/issues?session=195"
    )
  })
})

describe("an issue's page in last session", () => {
  const outline = (court: number) => (
    <IssueOutline
      court={court}
      issue={insurance(court)}
      proposals={[]}
      voices={null}
      subIssues={null}
    />
  )

  it("says it is last session's, and links to the issue in the new one", () => {
    render(outline(194))
    const note = screen.getByRole("note")
    expect(note).toHaveTextContent(`session.last ${LAST}`)
    expect(note).toHaveTextContent("session.ended_more")
    expect(
      within(note).getByRole("link", {
        name: 'session.follow_issue {"session":"2027–2028"}'
      })
    ).toHaveAttribute("href", "/issues/195/insurance")
    expect(
      within(
        screen.getByRole("navigation", { name: "session.label" })
      ).getByRole("link", { name: "2027–2028" })
    ).toHaveAttribute("href", "/issues/195/insurance")
  })

  it("says nothing while its session runs", () => {
    clock.mockReturnValue(before)
    render(outline(194))
    expect(screen.queryByRole("note")).not.toBeInTheDocument()
  })

  it("says nothing on the new session's page", () => {
    render(outline(195))
    expect(screen.queryByRole("note")).not.toBeInTheDocument()
  })
})

describe("the note on other pages", () => {
  it("links to where the same thing can be followed in the new session", () => {
    render(
      <SessionNote
        court={194}
        hrefOf={court => `/issues/${court}/insurance/5372`}
      />
    )
    expect(
      screen.getByRole("link", {
        name: 'session.follow {"session":"2027–2028"}'
      })
    ).toHaveAttribute("href", "/issues/195/insurance/5372")
  })

  it("has no link where the page has no counterpart", () => {
    render(<SessionNote court={194} />)
    expect(screen.getByRole("note")).toHaveTextContent(`session.last ${LAST}`)
    expect(screen.queryByRole("link")).not.toBeInTheDocument()
  })
})
