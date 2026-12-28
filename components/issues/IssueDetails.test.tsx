import "@testing-library/jest-dom"
import { fireEvent, render, screen, within } from "@testing-library/react"
import { IssueDetails } from "./IssueDetails"
import type { Outcome } from "./outcome"
import type {
  BillGroup,
  IssueBill,
  IssuePageProps,
  SubIssueView
} from "./types"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key,
    i18n: { language: "en" }
  })
}))

jest.mock("../hearing/hearing", () => ({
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

const group = (title: string, ...bills: IssueBill[]): BillGroup => ({
  title,
  bills: bills.map(b => ({ ...b, title }))
})

const subIssue = (over: Partial<SubIssueView> = {}): SubIssueView => ({
  id: "pond-safety",
  name: "Pond Safety",
  hearing: {
    id: "hearing-1",
    eventId: 1,
    // Noon in Boston on May 12, 2025.
    startsAt: Date.UTC(2025, 4, 12, 16),
    committeeName: "Joint Committee on Ponds",
    transcripts: []
  },
  groups: [
    group(
      "An Act about pond safety",
      bill("S20", {
        counts: { total: 3, endorse: 2, neutral: 0, oppose: 1 },
        latestAction: {
          date: "2025-06-16T00:00:00",
          branch: "Senate",
          action: "Bill reported favorably by committee"
        },
        outcome: "advanced"
      }),
      bill("H10", {
        latestAction: {
          date: null,
          branch: "House",
          action: "New draft substituted, see S77"
        },
        outcome: "continued",
        continuedIn: "S77"
      })
    ),
    group("An Act about docks", bill("H30", { counts: null }))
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

/** A sub-issue of `outcomes.length` one-bill groups, in the order given. */
const long = (outcomes: (Outcome | null)[]) => {
  const groups = outcomes.map((outcome, i) =>
    group(`An Act numbered ${i}`, bill(`H${i}`, { outcome }))
  )
  return subIssue({ groups, billCount: groups.length, testimonyCount: 0 })
}

// The session runs until January 5, 2027; the pages change when it is over.
const during = Date.parse("2026-10-01T12:00:00-04:00")
const clock = jest.spyOn(Date, "now")
beforeEach(() => clock.mockReturnValue(during))
afterAll(() => clock.mockRestore())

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

  it("sums the issue up in numbers, leaving out a number that is zero", () => {
    render(
      <IssueDetails
        {...page([subIssue(), subIssue({ id: "b", testimonyCount: 0 })])}
      />
    )
    const glance = within(screen.getByRole("list", { name: "glance.label" }))
    expect(glance.getByText('bill_count {"count":6}')).toBeInTheDocument()
    expect(glance.getByText('glance.hearings {"count":2}')).toBeInTheDocument()
    expect(
      glance.getByText('outcome.advanced.count {"count":2}')
    ).toBeInTheDocument()
    expect(glance.getByText('testimony_count {"count":3}')).toBeInTheDocument()
  })

  it("leaves testimony out of the numbers when there is none", () => {
    render(<IssueDetails {...page([long([null, null])])} />)
    const glance = within(screen.getByRole("list", { name: "glance.label" }))
    expect(glance.queryByText(/testimony_count/)).not.toBeInTheDocument()
    expect(glance.queryByText(/outcome\.advanced/)).not.toBeInTheDocument()
  })

  it("explains how the page is built and what each standing means", () => {
    render(<IssueDetails {...page([subIssue()])} />)
    expect(screen.getByText("about.chosen")).toBeInTheDocument()
    expect(screen.getByText("outcome.study.meaning")).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "about.testimony_link" })
    ).toHaveAttribute("href", "/learn/testimony")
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

  it("counts where a sub-issue's bills stand", () => {
    render(<IssueDetails {...page([subIssue()])} />)
    const section = screen.getByRole("region", { name: "Pond Safety" })
    expect(section).toHaveTextContent(
      'outcome.advanced.count {"count":1}, outcome.continued.count {"count":1}, outcome.other.count {"count":1}.'
    )
  })

  it("links every bill and groups companions under their shared title", () => {
    render(<IssueDetails {...page([subIssue()])} />)
    expect(screen.getByRole("link", { name: "S.20" })).toHaveAttribute(
      "href",
      "/bills/194/S20"
    )
    const item = screen
      .getByRole("heading", { name: "An Act about pond safety" })
      .closest("li")!
    expect(within(item).getByRole("link", { name: "H.10" })).toHaveAttribute(
      "href",
      "/bills/194/H10"
    )
    expect(
      within(item).queryByRole("link", { name: "H.30" })
    ).not.toBeInTheDocument()
  })

  it("says where a bill stands beside the legislature's wording, and links the bill it continued in", () => {
    render(<IssueDetails {...page([subIssue()])} />)
    const item = screen
      .getByRole("heading", { name: "An Act about pond safety" })
      .closest("li")!
    expect(
      within(item).getByRole("button", { name: "billStatus:stage.advanced" })
    ).toBeInTheDocument()
    const s20 = within(item).getByRole("link", { name: "S.20" }).closest("li")!
    expect(s20).toHaveTextContent(
      'bill.latest_action_dated {"date":"Jun 16, 2025"} Bill reported favorably by committee'
    )
    expect(
      within(item).getByRole("link", { name: /bill\.continued_in .*S\.77/ })
    ).toHaveAttribute("href", "/bills/194/S77")
  })

  it("opens what a standing means, and what a term in the wording means", async () => {
    render(<IssueDetails {...page([subIssue()])} />)
    const item = screen
      .getByRole("heading", { name: "An Act about pond safety" })
      .closest("li")!

    fireEvent.click(
      within(item).getByRole("button", { name: "billStatus:stage.advanced" })
    )
    const standing = await screen.findByRole("tooltip")
    expect(standing).toHaveTextContent("outcome.advanced.meaning")

    fireEvent.click(
      within(item).getByRole("button", { name: "reported favorably" })
    )
    expect(
      await screen.findByText("glossary.reportedFavorably.def")
    ).toBeInTheDocument()
  })

  it("explains a term once in a section, at its first use", () => {
    const action = {
      date: null,
      branch: "Senate",
      action: "Accompanied a study order, see S2931"
    }
    render(
      <IssueDetails
        {...page([
          subIssue({
            groups: [
              group("An Act about weeds", bill("S1", { latestAction: action })),
              group("An Act about reeds", bill("S2", { latestAction: action }))
            ],
            billCount: 2
          })
        ])}
      />
    )
    expect(screen.getAllByRole("button", { name: "study order" })).toHaveLength(
      1
    )
  })

  it("shows a bill's testimony only where it has some", () => {
    render(<IssueDetails {...page([subIssue()])} />)
    expect(screen.getAllByText(/bill\.testimony /)).toHaveLength(1)
    expect(
      screen.getByText(/bill\.testimony .*"endorse":2/)
    ).toBeInTheDocument()
    expect(screen.getByText("bill.not_on_maple")).toBeInTheDocument()
    // Once in the issue's numbers and once for the section.
    expect(screen.getAllByText('testimony_count {"count":3}')).toHaveLength(2)
  })

  it("says once, for the section, that no one has testified yet", () => {
    render(<IssueDetails {...page([long([null, null])])} />)
    expect(screen.getAllByText("no_testimony")).toHaveLength(1)
  })

  it("folds a long section to the bills that moved, and opens to all of them", () => {
    render(
      <IssueDetails
        {...page([
          long([
            "advanced",
            "advanced",
            "continued",
            "advanced",
            "pending",
            "pending",
            null,
            "study",
            "study"
          ])
        ])}
      />
    )
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(4)
    const more = screen.getByRole("button", { name: 'show_all {"count":9}' })
    expect(more).toHaveAttribute("aria-expanded", "false")

    fireEvent.click(more)
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(9)
    expect(screen.getByRole("button", { name: "show_fewer" })).toHaveAttribute(
      "aria-expanded",
      "true"
    )
  })

  it("shows every bill of a short section, or one that would fold only a couple", () => {
    render(
      <IssueDetails
        {...page([
          long(["advanced", "study", null, null, null, null]),
          {
            ...long([
              "advanced",
              "advanced",
              "advanced",
              "advanced",
              "advanced",
              "study",
              "study"
            ]),
            id: "b"
          }
        ])}
      />
    )
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(13)
    expect(
      screen.queryByRole("button", { name: /show_/ })
    ).not.toBeInTheDocument()
  })

  it("opens a long section on at least three groups when nothing moved", () => {
    render(
      <IssueDetails
        {...page([long([null, null, null, null, null, null, null])])}
      />
    )
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(3)
  })

  it("offers a search of what was said only where the hearing has a transcript", () => {
    const withTranscript = subIssue({ id: "b", name: "Pond Funding" })
    withTranscript.hearing = {
      ...withTranscript.hearing!,
      transcripts: [{ video: 1, transcriptionId: "abc" }]
    }
    render(<IssueDetails {...page([subIssue(), withTranscript])} />)
    expect(screen.getAllByRole("search")).toHaveLength(1)
    expect(
      within(screen.getByRole("region", { name: "Pond Funding" })).getByRole(
        "searchbox",
        { name: "said.label" }
      )
    ).toBeInTheDocument()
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
    expect(screen.queryByRole("list", { name: "glance.label" })).toBeNull()
  })

  it("says its session is over from January 6, 2027, and no conference sits then", () => {
    const sitting = subIssue({
      conferences: [
        { court: 194, id: "pond-act", name: "Pond Act", status: "appointed" }
      ]
    })
    clock.mockReturnValue(Date.parse("2027-01-05T23:59:59-05:00"))
    const { unmount } = render(<IssueDetails {...page([sitting])} />)
    expect(screen.queryByRole("note")).not.toBeInTheDocument()
    expect(screen.getByText("conference.sitting")).toBeInTheDocument()
    unmount()
    clock.mockReturnValue(Date.parse("2027-01-06T00:00:00-05:00"))
    render(<IssueDetails {...page([sitting])} />)
    const note = screen.getByRole("note")
    expect(note).toHaveTextContent(/"date":"January 5, 2027"/)
    expect(note).toHaveTextContent("session.ended_more")
    expect(screen.queryByText("conference.sitting")).not.toBeInTheDocument()
    expect(screen.getByText("conference.closed")).toBeInTheDocument()
  })

  it("sets a conference apart, worded by whether it is still sitting", () => {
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
    expect(screen.getByText("conference.sitting")).toBeInTheDocument()
    expect(screen.getByText(/conference\.sitting_more/)).toBeInTheDocument()
    expect(
      screen.getAllByRole("button", { name: "conference.what" })
    ).toHaveLength(2)
    expect(screen.getByText("conference.closed")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Pond Act" })).toHaveAttribute(
      "href",
      "/conferences/194/pond-act"
    )
  })
})
