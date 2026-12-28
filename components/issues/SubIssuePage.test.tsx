import "@testing-library/jest-dom"
import { render, screen, within } from "@testing-library/react"
import type { SubIssuePageProps } from "./catalog"
import type { Proposal } from "./proposals"
import { SubIssuePage } from "./SubIssuePage"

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

const roofs: Proposal = {
  id: "H1",
  hearingId: null,
  billId: "H1",
  title: "An Act insuring old roofs",
  heardAs: [],
  numbers: ["H1", "S1"],
  heardCount: 2,
  hearings: [],
  stage: "filed",
  end: null,
  local: false,
  last: "",
  testimony: 0,
  cosigns: 0
}
const page: SubIssuePageProps = {
  court: 195,
  issueKey: "insurance",
  part: 5372,
  name: "Home insurance",
  covers: "What an insurer owes a homeowner.",
  proposals: [roofs],
  voices: null,
  menu: {
    entries: [
      { id: 5372, issue: "insurance", name: "Home insurance", count: 1 },
      { id: 5448, issue: "insurance", name: "Banking", count: 0 }
    ],
    other: 0,
    unsorted: 4,
    related: [
      {
        href: "/issues/195/taxes/5458",
        issue: "taxes",
        name: "Property taxes"
      }
    ]
  },
  hearings: [],
  before: {
    court: 194,
    hearings: [
      {
        id: 5372,
        startsAt: Date.UTC(2025, 8, 17, 16),
        committee: null,
        committeeCode: "J11",
        label: "Home Insurance",
        billCount: 21
      }
    ]
  }
}

describe("SubIssuePage", () => {
  it("lists its proposals, and its issue's other sub-issues beside them", () => {
    render(<SubIssuePage {...page} />)
    expect(
      screen.getByRole("heading", { level: 1, name: "Home insurance" })
    ).toBeInTheDocument()
    // Not heard yet, so it opens the bill's own page.
    expect(
      screen.getByRole("link", { name: /Insuring old roofs/ })
    ).toHaveAttribute("href", "/bills/195/H1")
    const menu = within(
      screen.getByRole("navigation", { name: "sub_issue.menu.title" })
    )
    expect(menu.getByRole("link", { name: /Home insurance/ })).toHaveAttribute(
      "aria-current",
      "page"
    )
    expect(menu.getByRole("link", { name: /Banking/ })).toHaveTextContent(
      "sub_issue.none"
    )
    expect(menu.getByRole("link", { name: /Property taxes/ })).toHaveAttribute(
      "href",
      "/issues/195/taxes/5458"
    )
    expect(
      menu.getByRole("link", { name: /^sub_issue.unsorted.name/ })
    ).toHaveAttribute("href", "/issues/195/insurance/unsorted")
    expect(menu.queryByText(/sub_issue.other/)).not.toBeInTheDocument()
    expect(
      screen.getByText("What an insurer owes a homeowner.")
    ).toBeInTheDocument()
  })

  it("can be followed before it has a bill, and shows what came before", () => {
    render(<SubIssuePage {...page} proposals={[]} />)
    expect(
      screen.getByRole("button", { name: "sub_issue.follow.follow" })
    ).toBeInTheDocument()
    expect(screen.getByText(/sub_issue.follow.none/)).toBeInTheDocument()
    expect(screen.getByText("sub_issue.empty")).toBeInTheDocument()
    expect(
      within(
        screen.getByRole("region", { name: /sub_issue.before/ })
      ).getByRole("link", { name: "Home Insurance" })
    ).toHaveAttribute("href", "/issues/194/insurance/5372")
  })

  it("has no follow button for the bills that fit none, or not sorted yet", () => {
    for (const part of [0, null]) {
      const { unmount } = render(
        <SubIssuePage {...page} part={part} name={null} covers={null} />
      )
      expect(
        screen.getByRole("heading", {
          level: 1,
          name: part === 0 ? /^sub_issue.other.name/ : "sub_issue.unsorted.name"
        })
      ).toBeInTheDocument()
      expect(
        screen.queryByRole("button", { name: /follow/ })
      ).not.toBeInTheDocument()
      // Bills nobody has sorted are in no part of the issue.
      expect(screen.queryAllByText(/^sub_issue.eyebrow/)).toHaveLength(
        part === 0 ? 1 : 0
      )
      // Its proposals can be opened, and followed there, as always.
      expect(
        screen.getByRole("link", { name: /Insuring old roofs/ })
      ).toBeInTheDocument()
      unmount()
    }
  })

  it("lists each hearing by its day and committee, and opens MAPLE's page of it", () => {
    render(
      <SubIssuePage
        {...page}
        court={194}
        issueKey="housing"
        part={5474}
        name="Rent"
        hearings={[
          {
            id: 5131,
            startsAt: Date.UTC(2025, 4, 6, 16),
            committee: "Joint Committee on Housing",
            committeeCode: "J28",
            label: "Late Files",
            billCount: 3
          }
        ]}
        before={{ court: 194, hearings: [] }}
      />
    )
    const hearings = within(
      screen.getByRole("region", { name: "sub_issue.hearings" })
    )
    expect(hearings.getByRole("link", { name: "May 6, 2025" })).toHaveAttribute(
      "href",
      "/hearing/5131"
    )
    expect(hearings.getByText(/Joint Committee on Housing/)).toBeInTheDocument()
    // Its bills are sorted one by one: the page says that is a draft.
    expect(screen.getByText(/^sorted.note/)).toBeInTheDocument()
  })
})
