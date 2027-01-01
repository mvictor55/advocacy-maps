import "@testing-library/jest-dom"
import { fireEvent, render, screen, within } from "@testing-library/react"
import type { PetitionStanding } from "../../functions/src/shared"
import { movesAmong } from "../../functions/src/shared"
import { journeyOf } from "./journey"
import { lineageChartOf } from "./lineageChart"
import type { ProposalBill, ProposalPageProps, WentTo } from "./loadProposal"
import { PRIMARY_CARE } from "./primaryCare.fixture"
import { ProposalPage, proposalTitle } from "./ProposalPage"
import { catalogHref } from "./session"
import { synthesisFor } from "./synthesis"
import { votesOf } from "./votes"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key,
    i18n: { language: "en" }
  })
}))

// The page reads its feature flags, which can be set from the address.
jest.mock("next/router", () => ({ useRouter: () => ({ query: {} }) }))
// The follow button has its own tests; here it is a mark that it is there.
jest.mock("./FollowThread", () => ({
  FollowThread: ({
    thread,
    ended
  }: {
    thread: { billIds: string[] }
    ended?: boolean
  }) =>
    ended ? null : (
      <button type="button">{`follow ${thread.billIds.join(" ")}`}</button>
    )
}))
jest.mock("typesense", () => ({ SearchClient: jest.fn() }))
jest.mock("../db/lobbying", () => ({
  fetchFilingsForBill: jest.fn(async (_court: number, id: string) =>
    id === "S867"
      ? [
          { clientNameNorm: "pond owners", position: "Support" },
          {
            clientNameNorm: "pond owners",
            position: "Support - with amendment"
          },
          { clientNameNorm: "reed growers", position: "Oppose" },
          { clientNameNorm: "dock builders", position: "" }
        ]
      : []
  )
}))
jest.mock("../hearing/hearing", () => ({
  fetchHearingData: jest.fn(),
  fetchTranscriptionData: jest.fn(),
  formatMilliseconds: () => "00:00",
  formatTotalSeconds: () => "0"
}))

const MOVES = movesAmong(
  new Map(
    PRIMARY_CARE.map(({ id, history }) => [
      id,
      {
        id,
        title: "",
        actions: history.map(h => h.action),
        branches: history.map(h => h.branch),
        dates: history.map(h => h.date)
      }
    ])
  )
)

const TITLE = "An Act relative to primary care for you"

const bill = (id: string, over: Partial<ProposalBill> = {}): ProposalBill => ({
  id,
  court: 194,
  title: TITLE,
  sponsor: null,
  counts: { total: 0, cosigns: 0, endorse: 0, neutral: 0, oppose: 0 },
  latestAction: null,
  outcome: null,
  continuedIn: null,
  stage: "hearing",
  end: null,
  went: [],
  latest: null,
  ...over
})

/** The page of S.867, which was replaced and is now S.3141, with the House's
 * H.5630 in a conference committee. */
const page = (over: Partial<ProposalPageProps> = {}): ProposalPageProps => ({
  court: 194,
  id: "S867",
  title: TITLE,
  bills: [
    bill("S867", {
      latest: {
        action: "New draft substituted, see S3116",
        date: "2026-06-11T10:00:00"
      }
    })
  ],
  now: {
    proposal: { id: "S3141", title: TITLE },
    fate: { id: "S3141", stage: "conference", end: null, went: [] }
  },
  petition: null,
  parts: [
    {
      issue: "health-costs",
      id: 5162,
      name: "Primary care",
      checked: false
    }
  ],
  came: [],
  went: [
    {
      bill: "S867",
      to: "S3116",
      proposal: { id: "S3116", title: TITLE },
      line: {
        how: "replaced",
        action: "New draft substituted, see S3116",
        on: "S867",
        date: "2026-06-11T10:00:00"
      },
      within: false,
      others: 0,
      now: {
        proposal: { id: "S3141", title: TITLE },
        fate: { id: "S3141", stage: "conference", end: null, went: [] }
      }
    }
  ],
  corrections: [],
  numbers: ["S867", "S3116", "S3141"],
  combined: { replaced: [], attached: [] },
  differences: [],
  apart: [],
  record: {
    hearings: [],
    sentTo: null,
    bills: [{ id: "S867", sponsor: "Ada Pond" }],
    chosen: [],
    committeeCode: null
  },
  labels: [],
  summary: { billId: "S867", text: "It would raise primary care spending." },
  journey: journeyOf(PRIMARY_CARE, [
    { id: 5162, date: "2025-05-12", heard: ["S867"] }
  ]),
  chart: lineageChartOf(PRIMARY_CARE, MOVES),
  hearings: [
    {
      id: "hearing-5162",
      eventId: 5162,
      // One in the afternoon in Boston on May 12, 2025.
      startsAt: Date.UTC(2025, 4, 12, 17),
      committeeName: "Joint Committee on Health Care Financing",
      transcripts: [],
      bills: ["S867"],
      held: true
    }
  ],
  hearingsListed: true,
  votes: votesOf(
    194,
    PRIMARY_CARE.map(b => ({
      id: b.id,
      history: b.history.map(h => ({
        Date: h.date,
        Branch: h.branch,
        Action: h.action
      }))
    }))
  ),
  reports: [
    {
      bill: "S867",
      committee: { code: "J24", name: "Joint Committee on Ponds" },
      action: "Favorable",
      votes: []
    },
    {
      bill: "S867",
      committee: { code: "S30", name: null },
      action: "Favorable with Amendment",
      votes: [
        {
          question: "Ought to pass with an amendment - New Draft",
          date: "2026-06-11",
          favorable: [
            { code: "AAA1", name: "Ada Pond" },
            { code: "BBB1", name: null }
          ],
          adverse: [],
          reserveRight: [{ code: "CCC1", name: "Cy Reed" }],
          noVoteRecorded: []
        }
      ]
    }
  ],
  synthesis: null,
  texts: [
    {
      from: "S867",
      to: "S3116",
      same: false,
      counts: { same: 3, changed: 5, added: 2, removed: 1 },
      words: { from: 1200, to: 1500 }
    }
  ],
  conference: null,
  biggerBills: [],
  testimony: [
    {
      id: "t1",
      author: "River Stone",
      position: "endorse",
      bills: ["S867"],
      publishedAt: Date.UTC(2025, 4, 14, 16),
      excerpt: "Primary care needs this."
    }
  ],
  testimonyListed: true,
  neighbors: [],
  ...over
})

/** One bill at a step, with nothing before or after it. */
const at = (
  stage: ProposalBill["stage"],
  end: ProposalBill["end"] = null,
  over: Partial<ProposalPageProps> = {}
) =>
  page({
    bills: [bill("S867", { stage, end })],
    now: {
      proposal: { id: "S867", title: TITLE },
      fate: { id: "S867", stage, end, went: [] }
    },
    went: [],
    numbers: ["S867"],
    texts: [],
    ...over
  })

const show = (props = page()) => render(<ProposalPage {...props} />)
const statuses = () =>
  within(screen.getByRole("list", { name: "proposal.statuses" }))
const region = (name: string | RegExp) =>
  within(screen.getByRole("region", { name }))

// The session runs until January 5, 2027; the pages change when it is over.
const during = Date.parse("2026-10-01T12:00:00-04:00")
const after = Date.parse("2027-02-22T12:00:00-05:00")
const clock = jest.spyOn(Date, "now")
beforeEach(() => clock.mockReturnValue(during))
afterAll(() => clock.mockRestore())

describe("a proposal's name and place", () => {
  it("is named by a short form of its title, with the whole under it", () => {
    show()
    expect(
      screen.getByRole("heading", { level: 1, name: "Primary care for you" })
    ).toBeInTheDocument()
    expect(screen.getByText(TITLE)).toBeInTheDocument()
    expect(proposalTitle(page())).toBe("Primary care for you")
    expect(proposalTitle({ id: "H9", title: "" })).toBe("H.9")
  })

  it("links to each level above it, its sub-issue last", () => {
    show()
    const trail = within(
      screen.getByRole("navigation", { name: "trail.label" })
    )
    expect(
      trail.getAllByRole("link").map(link => link.getAttribute("href"))
    ).toEqual([
      catalogHref(194),
      catalogHref(194, { hash: "topic-health" }),
      "/issues/194/health-costs",
      "/issues/194/health-costs/5162"
    ])
  })

  it("goes no further than what its sub-issues have in common", () => {
    const [one] = page().parts
    const links = () =>
      within(screen.getByRole("navigation", { name: "trail.label" }))
        .getAllByRole("link")
        .map(link => link.getAttribute("href"))
    const { unmount } = show(page({ parts: [one, { ...one, id: 5402 }] }))
    expect(links()).toHaveLength(3)
    expect(links()[2]).toBe("/issues/194/health-costs")
    unmount()
    show(page({ parts: [one, { ...one, issue: "taxes", id: 5458 }] }))
    expect(links()).toEqual([catalogHref(194)])
  })

  it("has only the session above one in no issue", () => {
    show(page({ parts: [] }))
    expect(
      within(screen.getByRole("navigation", { name: "trail.label" }))
        .getAllByRole("link")
        .map(link => link.getAttribute("href"))
    ).toEqual([catalogHref(194)])
  })
})

describe("where each of its bills stands", () => {
  const study = "Accompanied a study order, see H5281 (under House Rule 27)"
  const favorable =
    "Bill reported favorably by committee and referred to the committee on Senate Ways and Means"
  const apartFates = page({
    id: "H1744",
    bills: [
      bill("S1196", {
        stage: "reported",
        latest: { action: favorable, date: "2026-03-09T10:00:00" }
      }),
      bill("H1744", {
        end: "study",
        latest: { action: study, date: "2026-03-26T10:00:00" }
      })
    ],
    now: {
      proposal: { id: "H1744", title: TITLE },
      fate: { id: "S1196", stage: "reported", end: null, went: [] }
    },
    went: [],
    numbers: ["H1744", "S1196"]
  })

  it("says each one's own, with the Legislature's words and day", () => {
    show(apartFates)
    const [senate, house] = statuses().getAllByRole("listitem")
    expect(senate).toHaveTextContent(/S\.1196 · billStatus:/)
    expect(senate).toHaveTextContent(`“${favorable}” · Mar 9, 2026`)
    expect(house).toHaveTextContent(/H\.1744 · billStatus:[\w.]*study/)
    expect(house).toHaveTextContent(`“${study}” · Mar 26, 2026`)
    // The steps drawn above them are of one bill, which it names.
    expect(
      screen.getByText('proposal.track {"bill":"S.1196"}')
    ).toBeInTheDocument()
  })

  it("asks for testimony on the one still alive", () => {
    show(apartFates)
    expect(screen.getByText(/proposal\.your_one_of/)).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: 'hearing.write {"bill":"S.1196"}' })
    ).toHaveAttribute("href", "/submit-testimony?billId=S1196&court=194")
  })

  it("says where a replaced bill's idea is now, and links there", () => {
    show()
    const row = statuses().getByRole("listitem")
    expect(row).toHaveTextContent(/proposal\.stands_now_later.*S\.3141/)
    expect(
      within(row).getByRole("link", { name: 'proposal.see {"bill":"S.3141"}' })
    ).toHaveAttribute("href", "/issues/194/proposals/S3141")
    expect(row).toHaveTextContent(
      /proposal\.record_line .*New draft substituted, see S3116/
    )
    expect(screen.getByText(/proposal\.your_moved/)).toBeInTheDocument()
  })

  it("says who it went with, and keeps both where it went two ways", () => {
    const went = (from: string, to: string, others: number): WentTo => ({
      bill: from,
      to,
      proposal: { id: to, title: TITLE },
      line: {
        how: "replaced",
        action: `Accompanied a new draft, see ${to}`,
        on: from,
        date: "2025-11-17T10:00:00"
      },
      within: false,
      others,
      now: {
        proposal: { id: to, title: TITLE },
        fate: { id: to, stage: "reported", end: null, went: [] }
      }
    })
    show(
      page({
        id: "H80",
        bills: [bill("H80"), bill("S33")],
        went: [went("H80", "H4746", 5), went("S33", "S2516", 2)]
      })
    )
    const [house, senate] = statuses().getAllByRole("listitem")
    expect(house).toHaveTextContent(
      'proposal.with_others.replaced {"count":5,"to":"H.4746"}'
    )
    expect(senate).toHaveTextContent(
      'proposal.with_others.replaced {"count":2,"to":"S.2516"}'
    )
    for (const [row, to] of [
      [house, "H4746"],
      [senate, "S2516"]
    ] as const)
      expect(
        within(row).getByRole("link", { name: /proposal\.see/ })
      ).toHaveAttribute("href", `/issues/194/proposals/${to}`)
  })
})

describe("a combined proposal", () => {
  const came = (from: string, how: "replaced" | "attached", testimony = 0) => ({
    bill: from,
    to: "H4746",
    proposal: { id: from, title: `An Act on ${from}` },
    line: {
      how,
      action:
        how === "replaced"
          ? "Accompanied a new draft, see H4746"
          : "Accompanied H4746",
      on: from,
      date: "2025-11-17T10:00:00"
    },
    testimony
  })

  it("lists what was rewritten in it, and links to what changed", () => {
    show(
      page({
        combined: { replaced: ["H78", "H80"], attached: [] },
        came: [came("H78", "replaced", 3), came("H80", "replaced")]
      })
    )
    expect(
      screen.getByRole("link", { name: 'proposal.combines {"count":2}' })
    ).toHaveAttribute("href", "#came")
    const list = region('proposal.combines {"count":2}')
    expect(list.getByText(/proposal\.came\.rewrote/)).toBeInTheDocument()
    expect(
      list.getByRole("link", { name: "proposal.came.see_text" })
    ).toHaveAttribute("href", "#text")
    expect(list.getByRole("link", { name: "H.78" })).toHaveAttribute(
      "href",
      "/issues/194/proposals/H78"
    )
    expect(
      list.getByText(/proposal\.came\.testimony \{"count":3\}/)
    ).toBeInTheDocument()
    // The testimony on each stays on its page, which this one leads to.
    expect(
      region("hearing.testimony.title").getByRole("link", { name: "H.78" })
    ).toHaveAttribute("href", "/issues/194/proposals/H78#testimony")
  })

  it("says of attached bills that the text did not change", () => {
    show(
      page({
        combined: { replaced: [], attached: ["H78"] },
        came: [came("H78", "attached")]
      })
    )
    const list = region('proposal.combines {"count":1}')
    expect(
      list.getByText('proposal.came.attached {"count":1,"bill":"H.4746"}')
    ).toBeInTheDocument()
    expect(list.queryByText(/proposal\.came\.rewrote/)).toBeNull()
  })

  it("suggests following each of its sub-issues, until its session is over", () => {
    const combined = page({
      parts: [
        ...page().parts,
        {
          issue: "housing",
          id: 5367,
          name: "Zoning",
          checked: false
        }
      ],
      combined: { replaced: ["H78", "H80"], attached: [] },
      came: [came("H78", "replaced"), came("H80", "replaced")]
    })
    const { unmount } = render(<ProposalPage {...combined} />)
    expect(
      screen.getByText(/proposal\.follow_subjects\.lead \{"count":2\}/)
    ).toBeInTheDocument()
    expect(
      screen
        .getAllByRole("link", { name: /^proposal\.follow_subjects\.one/ })
        .map(a => a.getAttribute("href"))
    ).toEqual([
      "/issues/194/health-costs/5162#follow",
      "/issues/194/housing/5367#follow"
    ])
    unmount()
    clock.mockReturnValue(after)
    show(combined)
    expect(screen.queryByText(/proposal\.follow_subjects/)).toBeNull()
  })

  it("does not say so of a new draft of one bill", () => {
    show(page({ came: [came("H78", "replaced")] }))
    expect(screen.queryByText(/proposal\.follow_subjects/)).toBeNull()
    expect(screen.queryByText(/proposal\.combines/)).toBeNull()
    expect(
      region("proposal.nav.came").getByText(/proposal\.came\.one/)
    ).toBeInTheDocument()
  })
})

describe("how its bills differ", () => {
  const two = (over: Partial<ProposalPageProps> = {}) =>
    page({
      id: "H80",
      bills: [bill("H80"), bill("S33")],
      texts: [{ ...page().texts[0], from: "H80", to: "S33", same: true }],
      differences: [
        { what: "Ends", says: { H80: "In 2027", S33: "In 2026" } },
        { what: "Fee", says: { H80: "$5", S33: "Not mentioned" } }
      ],
      ...over
    })

  it("has a row for each bill, a column for each difference, and its status", () => {
    show(two())
    const own = region("thread.nav.differences")
    const rows = own
      .getAllByRole("row")
      .map(row => Array.from(row.children, cell => cell.textContent))
    expect(rows).toHaveLength(3)
    expect(rows[0]).toEqual([
      "proposal.differences.bill",
      "Ends",
      "Fee",
      "proposal.differences.status"
    ])
    // A cell has the name of its column for a phone, where it is over it.
    expect(rows[1].slice(0, 3)).toEqual(["H.80", "EndsIn 2027", "Fee$5"])
    expect(rows[2].slice(0, 3)).toEqual([
      "S.33",
      "EndsIn 2026",
      "FeeNot mentioned"
    ])
    expect(own.getByText(/proposal\.differences\.who/)).toBeInTheDocument()
  })

  it("has the link to the texts, in place of the section on why", () => {
    show(two())
    const compare = { name: /proposal\.why\.compare/ }
    expect(
      region("thread.nav.differences").getByRole("link", compare)
    ).toHaveAttribute(
      "href",
      "/issues/194/proposals/H80/compare?from=H80&to=S33"
    )
    expect(region("proposal.nav.why").queryByRole("link", compare)).toBeNull()
  })

  it("is in the menu, and is left out where nothing differs", () => {
    const { unmount } = show(two())
    const link = { name: "thread.nav.differences" }
    expect(screen.getAllByRole("link", link)[0]).toHaveAttribute(
      "href",
      "#differences"
    )
    unmount()
    show(two({ differences: [] }))
    expect(screen.queryByRole("link", link)).toBeNull()
    expect(
      screen.queryByRole("region", { name: "thread.nav.differences" })
    ).toBeNull()
  })
})

describe("why its bills are together", () => {
  it("gives the rule, and opens the texts side by side", () => {
    show(
      page({
        id: "H80",
        bills: [bill("H80"), bill("S33")],
        texts: [{ ...page().texts[0], from: "H80", to: "S33", same: true }]
      })
    )
    const why = region("proposal.nav.why")
    expect(why.getByText('proposal.why.same {"count":2}')).toBeInTheDocument()
    expect(why.getByText("proposal.why.rule")).toBeInTheDocument()
    expect(
      why.getByRole("link", { name: /proposal\.why\.compare/ })
    ).toHaveAttribute(
      "href",
      "/issues/194/proposals/H80/compare?from=H80&to=S33"
    )
  })

  it("says who told one like it apart, and has no such section otherwise", () => {
    const { unmount } = show()
    expect(screen.queryByRole("region", { name: /nav\.why/ })).toBeNull()
    unmount()
    show(
      page({
        apart: [
          {
            bill: "H5447",
            by: "person",
            checked: true,
            who: "someone",
            why: "One says 150%, the other 180%."
          }
        ]
      })
    )
    const why = region("proposal.nav.why_alone")
    expect(why.getByText(/One says 150%/)).toBeInTheDocument()
    expect(why.getByText("proposal.why.by_person")).toBeInTheDocument()
    expect(
      why.getByRole("link", { name: 'proposal.see {"bill":"H.5447"}' })
    ).toHaveAttribute("href", "/issues/194/proposals/H5447")
  })
})

it("tells of a mistake in the record, and that MAPLE read it another way", () => {
  show(
    page({
      corrections: [
        {
          bill: "S3249",
          line: "New draft (Creem) of S3094",
          names: "S3094",
          means: "S3092",
          why: "Both are Newton's."
        }
      ]
    })
  )
  const path = region("thread.nav.path")
  expect(
    path.getByText(/proposal\.correction\.what .*"means":"S\.3092"/)
  ).toHaveTextContent("Both are Newton's.")
  expect(path.getByText("proposal.correction.who")).toBeInTheDocument()
})

describe("an initiative petition", () => {
  const petition = (
    standing: PetitionStanding,
    stage: ProposalBill["stage"] = "hearing",
    question: number | null = null
  ) =>
    // Its bill stands where the petition does (asPetition in standing.ts).
    at(stage, standing, {
      petition: { standing, question, year: 2026 },
      journey: [],
      chart: null
    })
  const track = () =>
    ["heard", "advanced", "passedOne", "passedBoth", "toVoters", "law"].filter(
      step =>
        screen
          .queryAllByText(`billStatus:stage.${step}`)
          .some(el => el.hasAttribute("data-on"))
    )

  it("draws the petition's own steps, and no vote it never had", () => {
    show(petition("approved", "law", 4))
    expect(track()).toEqual(["heard", "toVoters", "law"])
    expect(
      screen.getByText(
        /billStatus:petition\.question \{"number":4,"year":2026\}/
      )
    ).toBeInTheDocument()
    expect(
      screen.getByText(/thread\.your_petition\.approved/)
    ).toBeInTheDocument()
  })

  it("says MAPLE has no result, and asks for no testimony, where it has none", () => {
    // Its session's end is not the petition's.
    for (const now of [during, after]) {
      clock.mockReturnValue(now)
      const { unmount } = show(petition("noResult"))
      expect(
        screen.getByText("billStatus:petition.unknown")
      ).toBeInTheDocument()
      expect(
        screen.getByText(/thread\.your_petition\.noResult/)
      ).toBeInTheDocument()
      expect(screen.queryByText(/hearing\.write/)).not.toBeInTheDocument()
      unmount()
    }
  })

  it("still takes testimony before the vote", () => {
    show(petition("toVoters"))
    expect(screen.getByText(/hearing\.write/)).toBeInTheDocument()
    expect(
      screen.getByText(/thread\.your_petition\.toVoters.*"year":2026/)
    ).toBeInTheDocument()
  })
})

describe("what a reader can do", () => {
  it("asks for no testimony on what is law, and says so of what was set aside", () => {
    const { unmount } = show(at("law"))
    expect(
      screen.queryByRole("link", { name: /hearing\.write/ })
    ).not.toBeInTheDocument()
    expect(screen.getByText(/thread\.your_law/)).toBeInTheDocument()
    unmount()
    show(at("reported", "study"))
    expect(screen.getByText(/thread\.your_aside/)).toBeInTheDocument()
  })

  it("changes as January 6, 2027 begins in Boston, and not a minute before", () => {
    clock.mockReturnValue(Date.parse("2027-01-05T23:59:59-05:00"))
    const { unmount } = show(at("reported"))
    expect(
      screen.getByRole("link", { name: /hearing\.write/ })
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /^follow/ })).toBeInTheDocument()
    expect(screen.queryByText(/thread\.your_over/)).not.toBeInTheDocument()
    unmount()
    clock.mockReturnValue(Date.parse("2027-01-06T00:00:00-05:00"))
    show(at("reported"))
    expect(
      screen.getByText(
        /thread\.your_over.*"session":"2025–2026".*"ended":"January 5, 2027"/
      )
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("link", { name: /hearing\.write/ })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: /^follow/ })
    ).not.toBeInTheDocument()
  })

  it("keeps the follow button on what became law, session over or not", () => {
    clock.mockReturnValue(after)
    show(at("law"))
    expect(screen.getByRole("button", { name: /^follow/ })).toBeInTheDocument()
  })

  it("sends testimony to the bill that has the idea now", () => {
    show()
    expect(
      screen.getByRole("link", { name: 'hearing.write {"bill":"S.3141"}' })
    ).toHaveAttribute("href", "/submit-testimony?billId=S3141&court=194")
  })

  it("offers to follow it across the bills it goes on to", () => {
    show()
    expect(
      screen.getByRole("button", { name: "follow S867 S3116 S3141" })
    ).toBeInTheDocument()
  })
})

describe("the summary", () => {
  it("says whose it is", () => {
    const { unmount } = show()
    const summary = region("thread.nav.summary")
    expect(
      summary.getByText("It would raise primary care spending.")
    ).toBeInTheDocument()
    expect(
      summary.getByText(/proposal\.summary\.of_own.*S\.867/)
    ).toBeInTheDocument()
    unmount()
    show(page({ summary: { billId: "S1", text: "As first filed." } }))
    expect(
      screen.getByText(/proposal\.summary\.of_earlier \{"bill":"S\.1"/)
    ).toBeInTheDocument()
  })

  it("is left out where MAPLE has none", () => {
    show(page({ summary: null }))
    expect(
      screen.queryByRole("region", { name: "thread.nav.summary" })
    ).not.toBeInTheDocument()
  })
})

describe("how it moved, and the votes on it", () => {
  it("draws a row for each bill number and says the same of each in words", () => {
    show()
    const picture = within(
      screen.getByRole("group", { name: "thread.picture.label" })
    )
    expect(
      picture.getAllByRole("link").map(link => link.getAttribute("href"))
    ).toEqual([
      "/bills/194/S867",
      "/bills/194/S3116",
      "/bills/194/S3141",
      "/bills/194/H5618",
      "/bills/194/H5630"
    ])
    expect(
      picture.getByText(
        /thread\.picture\.row \{"from":"Feb 27, 2025","to":"Jun 18, 2026"\}/
      )
    ).toBeInTheDocument()
    // Only the bill that carries the thread is said to.
    expect(picture.getAllByText(/thread\.picture\.row_now/)).toHaveLength(1)
  })

  it("tells the main steps in date order, and every step in the record's words when asked", () => {
    show()
    const steps = within(
      screen.getByRole("list", { name: "thread.path.steps" })
    )
    // The picture shows the moves between numbers, so the steps leave them out.
    expect(steps.getAllByRole("listitem")).toHaveLength(7)
    expect(steps.queryByText(/Reprinted, as amended/)).not.toBeInTheDocument()
    fireEvent.click(
      screen.getByRole("checkbox", { name: "thread.path.wording" })
    )
    expect(steps.getAllByRole("listitem")).toHaveLength(12)
    expect(steps.getByText("billStatus:stage.heard")).toBeInTheDocument()
    expect(
      steps.getByText(
        'billStatus:named.passedBy {"chamber":"billStatus:chamber.Senate"}'
      )
    ).toBeInTheDocument()
    expect(
      steps.getByText(/thread\.step\.tally \{"yeas":35,"nays":4\}/)
    ).toBeInTheDocument()
    expect(
      steps.getByText(/Reprinted, as amended, see S3141/)
    ).toBeInTheDocument()
    expect(
      steps.getAllByText(/thread\.step\.with \{"bills":"S\.3116"\}/)
    ).toHaveLength(1)
  })

  it("lists the votes on the bill, and folds the votes on amendments", () => {
    show()
    const votes = within(
      screen.getByRole("region", { name: "thread.votes.title" })
    )
    expect(
      votes.getByText('thread.votes.amendments {"count":4}')
    ).toBeInTheDocument()
    expect(
      votes.getByText('thread.votes.tally {"yeas":35,"nays":4}')
    ).toBeInTheDocument()
    expect(
      votes.getByRole("link", { name: 'thread.votes.roll_call {"number":197}' })
    ).toHaveAttribute(
      "href",
      "https://malegislature.gov/RollCall/194/SenateRollCall197.pdf"
    )
  })

  it("says in a line where there is no vote, no move or no testimony", () => {
    show(
      at("hearing", null, {
        votes: [],
        reports: [],
        chart: lineageChartOf(PRIMARY_CARE.slice(0, 1), []),
        journey: [],
        testimony: []
      })
    )
    expect(screen.getByText("thread.votes.none")).toBeInTheDocument()
    expect(
      screen.getByText('proposal.path.not_moved {"count":1}')
    ).toBeInTheDocument()
    expect(screen.getByText("thread.path.no_steps")).toBeInTheDocument()
    expect(screen.getByText("thread.testimony.none")).toBeInTheDocument()
    expect(
      screen.queryByRole("group", { name: "thread.picture.label" })
    ).not.toBeInTheDocument()
  })

  it("lists each committee's report, and names the members where votes are recorded", () => {
    show()
    const reports = within(
      screen.getByRole("list", { name: "thread.reports.title" })
    )
    expect(reports.getAllByRole("listitem")).toHaveLength(1)
    // A committee MAPLE has no name for is shown by its code.
    expect(
      reports.getByText(/thread\.reports\.unnamed \{\\"code\\":\\"S30\\"\}/)
    ).toBeInTheDocument()
    expect(
      reports.getByText(
        'thread.reports.tally {"favorable":2,"adverse":0,"reserveRight":1,"noVoteRecorded":0}'
      )
    ).toBeInTheDocument()
    // A member MAPLE has no name for is shown by code too.
    expect(reports.getByText("Ada Pond, BBB1")).toBeInTheDocument()
    expect(reports.getByText("Cy Reed")).toBeInTheDocument()
  })

  it("has the bills with no recorded vote in one line, and the committee's full name once", () => {
    const ponds = "Joint Committee on Ponds"
    const unvoted = (
      bill: string,
      committee: { code: string | null; name: string | null },
      action: string
    ) => ({ bill, committee, action, votes: [] })
    const own = { code: "J24", name: ponds }
    show(
      at("hearing", null, {
        record: {
          ...page().record,
          hearings: [
            {
              id: 5162,
              startsAt: Date.UTC(2025, 4, 12, 17),
              committee: ponds,
              code: "J24",
              topic: null
            }
          ]
        },
        hearings: [{ ...page().hearings[0], committeeName: ponds }],
        reports: [
          unvoted("S867", own, "Favorable"),
          unvoted("H1", own, "Favorable"),
          unvoted("S3116", { code: "S30", name: null }, "Study"),
          unvoted("H5", { code: null, name: null }, "Compromised Version")
        ]
      })
    )
    expect(
      screen.queryByRole("list", { name: "thread.reports.title" })
    ).toBeNull()
    const line = screen.getByText(/thread\.reports\.no_vote/).textContent!
    expect(line).toMatch(
      /S\.867, H\.1 \(thread\.reports\.line .*thread\.reports\.the_committee.*Favorable/
    )
    expect(line).toMatch(/; S\.3116 \(.*thread\.reports\.unnamed.*S30.*Study/)
    // No committee is made up for one the record does not name.
    expect(line).toMatch(/; H\.5 \(Compromised Version\)/)
    expect(screen.getAllByText(new RegExp(ponds))).toHaveLength(1)
    expect(
      screen.getByText(/proposal\.hearing\.heard_by_it/)
    ).toBeInTheDocument()
  })
})

describe("the rest of the record", () => {
  it("shows the testimony filed on any of its bill numbers", () => {
    show()
    const testimony = within(
      screen.getByRole("region", { name: "hearing.testimony.title" })
    )
    expect(testimony.getByText("River Stone")).toBeInTheDocument()
    expect(
      testimony.getByRole("link", { name: "hearing.testimony.read" })
    ).toHaveAttribute("href", "/testimony/t1")
  })

  it("links the conference committee where one has the bill", () => {
    render(
      <ProposalPage
        {...page({
          conference: {
            court: 194,
            id: "primary-care",
            name: "Primary care talks",
            status: "appointed"
          }
        })}
      />
    )
    expect(
      screen.getByRole("link", { name: "Primary care talks" })
    ).toHaveAttribute("href", "/conferences/194/primary-care")
  })

  it("lists each hearing, and offers its record to search where it has one", () => {
    const { unmount } = show()
    expect(
      region("thread.nav.hearing").getByText(
        /Joint Committee on Health Care Financing · May 12, 2025 · proposal\.hearing\.heard/
      )
    ).toBeInTheDocument()
    expect(screen.getByText("thread.hearing.no_transcript")).toBeInTheDocument()
    unmount()
    const [hearing] = page().hearings
    const transcripts = [{ video: 1, transcriptionId: "abc" }]
    show(page({ hearings: [{ ...hearing, transcripts }] }))
    expect(screen.getByRole("button", { name: "867" })).toBeInTheDocument()
  })

  it("says so where the hearings could not be read", () => {
    show(page({ hearings: [], hearingsListed: false }))
    expect(screen.getByText("proposal.hearing.unread")).toBeInTheDocument()
  })

  it("counts the lobbying disclosures on each bill number that has any", async () => {
    show()
    expect(
      await screen.findByText(
        'thread.lobbying.count {"bill":"S.867","count":4,"clients":3}'
      )
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        /thread\.lobbying\.positions \{"support":2,"oppose":1,"neutral":0,"none":1\}/
      )
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", {
        name: 'thread.lobbying.open {"bill":"S.867"}'
      })
    ).toHaveAttribute("href", "/lobbying/bills/194/S867")
    // The four numbers with no disclosures are not listed.
    expect(screen.getAllByText(/thread\.lobbying\.count/)).toHaveLength(1)
  })

  it("says what differs between two tied bills' texts, and opens the comparison", () => {
    show()
    const text = within(screen.getByRole("list", { name: "thread.nav.text" }))
    expect(
      text.getByText(
        /thread\.text\.counts \{"from":"S\.867","to":"S\.3116","same":3,"changed":5,"added":2,"removed":1,"total":10\}/
      )
    ).toBeInTheDocument()
    expect(
      text.getByRole("link", { name: "thread.text.compare" })
    ).toHaveAttribute(
      "href",
      "/issues/194/proposals/S867/compare?from=S867&to=S3116"
    )
  })

  it("has no text section where MAPLE lacks the texts", () => {
    show(page({ texts: [] }))
    expect(
      screen.queryByRole("list", { name: "thread.nav.text" })
    ).not.toBeInTheDocument()
  })

  it("shows a synthesis as a draft, with what was read, and cites each sentence to the hearing", () => {
    render(
      <ProposalPage
        {...page({
          synthesis: { record: synthesisFor(194, 5162, "S867")!, eventId: 5162 }
        })}
      />
    )
    const said = within(screen.getByRole("region", { name: "thread.nav.said" }))
    expect(said.getByText("synthesis.unchecked")).toBeInTheDocument()
    expect(said.getByText(/176 of the 331 paragraphs/)).toBeInTheDocument()
    expect(
      said.getByText(/synthesis\.sides \{"count":25,"support":25,"oppose":0/)
    ).toBeInTheDocument()
    // A moment opens the hearing's recording there.
    expect(said.getAllByRole("link", { name: "1:37:30" })[0]).toHaveAttribute(
      "href",
      "/hearing/5162?t=5850"
    )
  })

  it("has no synthesis section where none has been made", () => {
    show()
    expect(
      screen.queryByRole("region", { name: "thread.nav.said" })
    ).not.toBeInTheDocument()
  })

  it("leads on to others in each of its sub-issues", () => {
    show(
      page({
        neighbors: [
          {
            part: {
              issue: "housing",
              id: 5474,
              name: "Rents",
              checked: false
            },
            proposals: [
              {
                id: "H1370",
                title: "An Act relative to hospital pricing",
                bills: [
                  { id: "H1370", stage: "passedOne", end: null, went: [] }
                ]
              }
            ]
          }
        ]
      })
    )
    const others = region(/^thread\.others\.in_sub_issue/)
    expect(
      others.getByRole("link", { name: "Hospital pricing" })
    ).toHaveAttribute("href", "/issues/194/proposals/H1370")
    expect(
      others.getByRole("link", { name: "proposal.all_in_sub_issue" })
    ).toHaveAttribute("href", "/issues/194/housing/5474")
  })
})
