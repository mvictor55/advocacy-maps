import "@testing-library/jest-dom"
import { fireEvent, render, screen, within } from "@testing-library/react"
import { IssueDetails } from "./IssueDetails"
import type { Outcome } from "./outcome"
import type {
  BillGroup,
  IssueBill,
  IssuePageProps,
  NeedsConfig,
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
  sponsor: null,
  counts: { total: 0, cosigns: 0, endorse: 0, neutral: 0, oppose: 0 },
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
  chosen: false,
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
        counts: { total: 3, cosigns: 7, endorse: 2, neutral: 0, oppose: 1 },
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

const page = (
  subIssues: SubIssueView[],
  over: Partial<IssuePageProps["issue"]> = {}
): IssuePageProps => ({
  issue: {
    id: "ponds",
    court: 194,
    name: "Ponds",
    description: "Bills about ponds.",
    needs: null,
    partOf: null,
    ...over
  },
  subIssues
})

/** Two surveys of what pond towns need: one need with bills further down
 * the page, one with bills on another issue's page, one with none. */
const needs: NeedsConfig = {
  intro: "Two towns asked their residents.",
  method: "A need is counted when a survey lists it.",
  also: "Named once: benches.",
  assessments: [
    {
      id: "north",
      place: "North Pond",
      title: "North Pond Survey",
      by: "North Pond Association",
      url: "https://example.org/north"
    },
    {
      id: "south",
      place: "South Pond",
      title: "South Pond Survey",
      by: "South Pond Association",
      url: "https://example.org/south"
    }
  ],
  needs: [
    {
      id: "weeds",
      name: "Fewer weeds",
      namedBy: ["south"],
      subIssueId: "pond-weeds",
      note: "Neither names reeds."
    },
    {
      id: "safety",
      name: "Safer swimming",
      namedBy: ["north", "south"],
      issueId: "pond-safety"
    },
    { id: "parking", name: "Parking", namedBy: ["north"] }
  ]
}

/** A sub-issue of bills chosen by hand. */
const chosen = (over: Partial<SubIssueView> = {}) =>
  subIssue({
    id: "pond-weeds",
    name: "Pond Weeds",
    chosen: true,
    hearing: null,
    groups: [
      group(
        "An Act about weeds",
        bill("H40", { sponsor: "Ada Reed", outcome: "advanced" })
      )
    ],
    billCount: 1,
    testimonyCount: 0,
    ...over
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

  it("names a bill's sponsor where MAPLE has one", () => {
    render(<IssueDetails {...page([chosen()])} />)
    expect(
      screen.getByText('bill.sponsor {"name":"Ada Reed"}')
    ).toBeInTheDocument()
    expect(screen.getAllByText(/^bill\.sponsor/)).toHaveLength(1)
  })

  it("says a section's bills were chosen by hand, in place of a hearing", () => {
    render(<IssueDetails {...page([chosen()])} />)
    const section = screen.getByRole("region", { name: "Pond Weeds" })
    expect(within(section).getByText("chosen.line")).toBeInTheDocument()
    expect(within(section).queryByText("no_hearing")).not.toBeInTheDocument()
    expect(within(section).queryByText(/^heard\./)).not.toBeInTheDocument()
    expect(
      within(section).getByText(/outcome\.advanced\.count/)
    ).toBeInTheDocument()
    expect(within(section).getByText("no_testimony")).toBeInTheDocument()
    // The page's numbers leave hearings out, and how to read it covers
    // chosen bills and not hearings.
    expect(screen.queryByText(/^glance\.hearings/)).not.toBeInTheDocument()
    expect(screen.getByText("about.picked")).toBeInTheDocument()
    expect(screen.queryByText("about.grouped")).not.toBeInTheDocument()
  })

  it("opens with what communities say they need, most named first", () => {
    render(<IssueDetails {...page([chosen()], { needs })} />)
    const block = screen.getByRole("region", { name: "needs.title" })
    expect(within(block).getByText(needs.intro)).toBeInTheDocument()
    expect(
      within(block)
        .getAllByRole("listitem")
        .slice(0, 3)
        .map(li => li.textContent)
    ).toEqual([
      expect.stringContaining("Safer swimming"),
      expect.stringContaining("Fewer weeds"),
      expect.stringContaining("Parking")
    ])
    expect(
      within(block).getByText('needs.count {"count":2,"total":2}')
    ).toBeInTheDocument()
    expect(
      within(block).getByText(
        'needs.named_by {"places":"North Pond, South Pond"}'
      )
    ).toBeInTheDocument()
    expect(within(block).getByText(needs.also!)).toBeInTheDocument()
  })

  it("links a need to its bills: a section of the page, or another issue", () => {
    render(<IssueDetails {...page([chosen()], { needs })} />)
    const block = screen.getByRole("region", { name: "needs.title" })
    expect(
      within(block).getByRole("link", {
        name: 'needs.bills_on {"need":"Fewer weeds"}'
      })
    ).toHaveAttribute("href", "#pond-weeds")
    expect(
      within(block).getByRole("link", {
        name: 'needs.bills_on {"need":"Safer swimming"}'
      })
    ).toHaveAttribute("href", "/issues/194/pond-safety")
    // A need with no bills on the issue pages has no link.
    expect(
      within(block).queryByRole("link", {
        name: 'needs.bills_on {"need":"Parking"}'
      })
    ).not.toBeInTheDocument()
  })

  it("links each assessment and says how the needs were counted", () => {
    render(<IssueDetails {...page([chosen()], { needs })} />)
    expect(screen.getByText(needs.method)).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "North Pond Survey" })
    ).toHaveAttribute("href", "https://example.org/north")
    expect(screen.getByText(/South Pond Association/)).toBeInTheDocument()
  })

  it("repeats a need's count and caution in the section with its bills", () => {
    render(<IssueDetails {...page([chosen(), subIssue()], { needs })} />)
    const section = screen.getByRole("region", { name: "Pond Weeds" })
    expect(
      within(section).getByText(
        'chosen.need {"need":"Fewer weeds","count":1,"total":2,"places":"South Pond"} Neither names reeds.'
      )
    ).toBeInTheDocument()
    // A section no need points to says nothing of the assessments.
    expect(
      within(screen.getByRole("region", { name: "Pond Safety" })).queryByText(
        /^chosen\.need/
      )
    ).not.toBeInTheDocument()
  })

  it("has no needs where the issue has none", () => {
    render(<IssueDetails {...page([subIssue()])} />)
    expect(
      screen.queryByRole("region", { name: "needs.title" })
    ).not.toBeInTheDocument()
    expect(screen.queryByText("about.picked")).not.toBeInTheDocument()
  })

  it("links back to the issue it is a part of", () => {
    render(
      <IssueDetails
        {...page([subIssue()], { partOf: { id: "water", name: "Water" } })}
      />
    )
    expect(
      screen.getByRole("link", { name: 'part_of {"name":"Water"}' })
    ).toHaveAttribute("href", "/issues/194/water")
  })
})
