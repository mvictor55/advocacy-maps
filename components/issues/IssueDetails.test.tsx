import "@testing-library/jest-dom"
import { render, screen, within } from "@testing-library/react"
import { IssueDetails } from "./IssueDetails"
import type { IssuePageProps, SubIssueView } from "./types"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key,
    i18n: { language: "en" }
  })
}))

const subIssue = (over: Partial<SubIssueView> = {}): SubIssueView => ({
  id: "pond-safety",
  name: "Pond Safety",
  hearing: {
    id: "hearing-1",
    eventId: 1,
    // Noon in Boston on May 12, 2025.
    startsAt: Date.UTC(2025, 4, 12, 16),
    committeeName: "Joint Committee on Ponds"
  },
  groups: [
    {
      title: "An Act about pond safety",
      bills: [
        {
          id: "S20",
          court: 194,
          title: "An Act about pond safety",
          counts: { total: 3, endorse: 2, neutral: 0, oppose: 1 },
          latestAction: {
            date: "2025-06-16T00:00:00",
            branch: "Senate",
            action: "Reported favorably"
          }
        },
        {
          id: "H10",
          court: 194,
          title: "An Act about pond safety",
          counts: { total: 0, endorse: 0, neutral: 0, oppose: 0 },
          latestAction: null
        }
      ]
    },
    {
      title: "An Act about docks",
      bills: [
        {
          id: "H30",
          court: 194,
          title: "An Act about docks",
          counts: null,
          latestAction: null
        }
      ]
    }
  ],
  billCount: 3,
  testimonyCount: 3,
  conferences: [],
  ...over
})

const page = (subIssues: SubIssueView[]): IssuePageProps => ({
  issue: {
    id: "ponds",
    court: 194,
    name: "Ponds",
    description: "Bills about ponds."
  },
  subIssues
})

describe("IssueDetails", () => {
  it("is the issue's name as the one h1, with a section per sub-issue", () => {
    render(
      <IssueDetails
        {...page([
          subIssue(),
          subIssue({ id: "pond-funding", name: "Pond Funding" })
        ])}
      />
    )
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1)
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Ponds")
    expect(
      screen.getByRole("region", { name: "Pond Safety" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("region", { name: "Pond Funding" })
    ).toBeInTheDocument()
    // The list of sub-issues links to each section.
    expect(
      within(screen.getByRole("navigation")).getByRole("link", {
        name: "Pond Funding"
      })
    ).toHaveAttribute("href", "#pond-funding")
  })

  it("has no list of sub-issues when there is only one", () => {
    render(<IssueDetails {...page([subIssue()])} />)
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument()
  })

  it("says which hearing a sub-issue comes from and links to it", () => {
    render(<IssueDetails {...page([subIssue()])} />)
    expect(
      screen.getByText(/heard\.committee_date .*Joint Committee on Ponds/)
    ).toHaveTextContent("May 12, 2025")
    expect(screen.getByRole("link", { name: "heard.link" })).toHaveAttribute(
      "href",
      "/hearing/1"
    )
  })

  it("links every bill and groups companions under their shared title", () => {
    render(<IssueDetails {...page([subIssue()])} />)
    expect(screen.getByRole("link", { name: "S.20" })).toHaveAttribute(
      "href",
      "/bills/194/S20"
    )
    const group = screen
      .getByRole("heading", { name: "An Act about pond safety" })
      .closest("li")!
    expect(within(group).getByRole("link", { name: "H.10" })).toHaveAttribute(
      "href",
      "/bills/194/H10"
    )
    expect(
      within(group).queryByRole("link", { name: "H.30" })
    ).not.toBeInTheDocument()
  })

  it("shows a bill's counts, or says there is none or the bill isn't on MAPLE", () => {
    render(<IssueDetails {...page([subIssue()])} />)
    expect(
      screen.getByText(/bill\.testimony .*"endorse":2/)
    ).toBeInTheDocument()
    expect(screen.getByText(/bill\.no_testimony/)).toBeInTheDocument()
    expect(screen.getByText(/bill\.not_on_maple/)).toBeInTheDocument()
    expect(
      screen.getByText(/bill\.latest_action_dated .*Reported favorably/)
    ).toHaveTextContent("Jun 16, 2025")
  })

  it("says so where MAPLE has no record of the hearing", () => {
    render(
      <IssueDetails
        {...page([
          subIssue({ name: null, hearing: null, groups: [], billCount: 0 })
        ])}
      />
    )
    expect(screen.getByRole("region", { name: "unnamed" })).toBeInTheDocument()
    expect(screen.getByText("no_hearing")).toBeInTheDocument()
    expect(screen.queryByRole("link", { name: "heard.link" })).toBeNull()
  })

  it("links a conference, worded by whether it is still sitting", () => {
    render(
      <IssueDetails
        {...page([
          subIssue({
            conferences: [
              {
                court: 194,
                id: "pond-act",
                name: "Pond Act",
                status: "appointed"
              },
              {
                court: 194,
                id: "dock-act",
                name: "Dock Act",
                status: "enacted"
              }
            ]
          })
        ])}
      />
    )
    expect(screen.getByText(/conference\.sitting/)).toBeInTheDocument()
    expect(screen.getByText(/conference\.closed/)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Pond Act" })).toHaveAttribute(
      "href",
      "/conferences/194/pond-act"
    )
  })
})
