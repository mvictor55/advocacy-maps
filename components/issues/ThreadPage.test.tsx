import "@testing-library/jest-dom"
import { fireEvent, render, screen, within } from "@testing-library/react"
import type { PetitionStanding } from "../../functions/src/shared"
import { journeyOf } from "./journey"
import { lineageChartOf } from "./lineageChart"
import type { ThreadView } from "./loadHearing"
import type { ThreadPageProps } from "./loadThread"
import { PRIMARY_CARE } from "./primaryCare.fixture"
import { catalogHref } from "./session"
import { synthesisFor } from "./synthesis"
import { ThreadPage, threadTitle } from "./ThreadPage"
import type { IssueBill } from "./types"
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

const TITLE = "An Act relative to primary care for you"

const bill = (id: string, over: Partial<IssueBill> = {}): IssueBill => ({
  id,
  court: 194,
  title: TITLE,
  sponsor: null,
  counts: { total: 0, cosigns: 0, endorse: 0, neutral: 0, oppose: 0 },
  latestAction: null,
  outcome: null,
  continuedIn: null,
  ...over
})

const thread: ThreadView = {
  id: "S867",
  carriedBy: bill("S3141"),
  heard: [bill("S867")],
  later: ["S3116", "S3141", "H5618", "H5630"].map(id => bill(id)),
  links: [
    {
      kind: "lineage",
      from: "S867",
      to: "S3116",
      action: "New draft substituted, see S3116"
    }
  ],
  stage: "conference",
  end: null,
  aside: [],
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
  testimonyCount: 1
}

const page = (over: Partial<ThreadPageProps> = {}): ThreadPageProps => ({
  issue: { id: "health-costs", court: 194, name: null },
  hearing: {
    id: "hearing-5162",
    eventId: 5162,
    // One in the afternoon in Boston on May 12, 2025.
    startsAt: Date.UTC(2025, 4, 12, 17),
    committeeName: "Joint Committee on Health Care Financing",
    transcripts: []
  },
  hearingName: "Primary care and the health care workforce",
  part: null,
  outside: false,
  held: true,
  thread,
  summary: { billId: "S3141", text: "It would raise primary care spending." },
  journey: journeyOf(PRIMARY_CARE, { date: "2025-05-12", heard: ["S867"] }),
  chart: lineageChartOf(PRIMARY_CARE),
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
  texts: [
    {
      from: "S867",
      to: "S3116",
      counts: { same: 3, changed: 5, added: 2, removed: 1 },
      words: { from: 1200, to: 1500 }
    }
  ],
  synthesis: null,
  conference: null,
  testimonyListed: true,
  neighbors: [
    {
      id: "H1370",
      title: "An Act relative to hospital pricing",
      billId: "H4999",
      stage: "passedOne",
      end: null
    }
  ],
  threadCount: 41,
  ...over
})

// The session runs until January 5, 2027; the pages change when it is over.
const during = Date.parse("2026-10-01T12:00:00-04:00")
const after = Date.parse("2027-02-22T12:00:00-05:00")
const clock = jest.spyOn(Date, "now")
beforeEach(() => clock.mockReturnValue(during))
afterAll(() => clock.mockRestore())

describe("ThreadPage, for an initiative petition", () => {
  const petition = (
    standing: PetitionStanding,
    over: Partial<ThreadView> = {}
  ): Partial<ThreadPageProps> => ({
    thread: {
      ...thread,
      later: [],
      links: [],
      stage: "hearing",
      petition: { standing, question: null, year: null },
      ...over
    },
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
    render(
      <ThreadPage
        {...page(
          petition("approved", {
            stage: "law",
            petition: { standing: "approved", question: 4, year: 2026 }
          })
        )}
      />
    )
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
      const { unmount } = render(<ThreadPage {...page(petition("noResult"))} />)
      expect(screen.getByText("billStatus:stage.noResult")).toBeInTheDocument()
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
    render(
      <ThreadPage
        {...page(
          petition("toVoters", {
            petition: { standing: "toVoters", question: null, year: 2026 }
          })
        )}
      />
    )
    expect(screen.getByText(/hearing\.write/)).toBeInTheDocument()
    expect(
      screen.getByText(/thread\.your_petition\.toVoters.*"year":2026/)
    ).toBeInTheDocument()
  })
})

describe("ThreadPage", () => {
  it("is named for the bill that carries it, and says how far it got", () => {
    render(<ThreadPage {...page()} />)
    expect(
      screen.getByRole("heading", { level: 1, name: "Primary care for you" })
    ).toBeInTheDocument()
    // Its title in full is under its name.
    expect(screen.getByText(new RegExp(TITLE))).toBeInTheDocument()
    expect(
      screen.getByText("billStatus:named.wentToConference")
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        /thread\.heard \{"count":1,"bills":"S\.867","date":"May 12, 2025"\}/
      )
    ).toBeInTheDocument()
    expect(threadTitle(page())).toBe("Primary care for you")
  })

  it("links to each level above it, the sub-issue last", () => {
    render(<ThreadPage {...page()} />)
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
    // The sub-issue goes by the plain name the standing list has for the
    // hearing, as its own page does (namesOfHearing), not the committee's.
    expect(
      trail.getByRole("link", { name: "Primary care and medical debt" })
    ).toBeInTheDocument()
    expect(
      trail.queryByRole("link", {
        name: "Primary care and the health care workforce"
      })
    ).not.toBeInTheDocument()
  })

  it("asks for no testimony on what is law, and says so of what was set aside", () => {
    const law = { ...page().thread, stage: "law" as const }
    const { unmount } = render(<ThreadPage {...page({ thread: law })} />)
    expect(
      screen.queryByRole("link", { name: /hearing\.write/ })
    ).not.toBeInTheDocument()
    expect(screen.getByText(/thread\.your_law/)).toBeInTheDocument()
    unmount()
    const { thread } = page()
    const aside = {
      ...thread,
      stage: "reported" as const,
      end: "study" as const,
      aside: [{ id: "S867", end: "study" as const }]
    }
    render(<ThreadPage {...page({ thread: aside })} />)
    expect(screen.getByText("billStatus:stage.study")).toBeInTheDocument()
    expect(screen.getByText(/thread\.your_aside/)).toBeInTheDocument()
  })

  it("says what became of each bill where one went to study and one did not", () => {
    const { thread } = page()
    render(
      <ThreadPage
        {...page({
          thread: {
            ...thread,
            stage: "reported",
            aside: [{ id: "S867", end: "study" }]
          }
        })}
      />
    )
    expect(
      screen.getByText(/thread\.fates\.study.*thread\.fates\.alive/)
    ).toBeInTheDocument()
    expect(screen.queryByText("billStatus:stage.study")).toBeNull()
    expect(
      screen.getByRole("link", { name: /hearing\.write/ })
    ).toHaveAttribute("href", expect.stringContaining("S3141"))
  })

  it("asks for no testimony once the session is over, and says why", () => {
    clock.mockReturnValue(after)
    render(<ThreadPage {...page()} />)
    expect(screen.getByText(/thread\.your_over/)).toBeInTheDocument()
    expect(
      screen.queryByRole("link", { name: /hearing\.write/ })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: /^follow/ })
    ).not.toBeInTheDocument()
  })

  it("changes as January 6, 2027 begins in Boston, and not a minute before", () => {
    clock.mockReturnValue(Date.parse("2027-01-05T23:59:59-05:00"))
    const { unmount } = render(<ThreadPage {...page()} />)
    expect(
      screen.getByRole("link", { name: /hearing\.write/ })
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /^follow/ })).toBeInTheDocument()
    expect(screen.queryByText(/thread\.your_over/)).not.toBeInTheDocument()
    unmount()
    clock.mockReturnValue(Date.parse("2027-01-06T00:00:00-05:00"))
    render(<ThreadPage {...page()} />)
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
    const law = { ...page().thread, stage: "law" as const }
    render(<ThreadPage {...page({ thread: law })} />)
    expect(screen.getByRole("button", { name: /^follow/ })).toBeInTheDocument()
  })

  it("sends testimony to the bill that carries the thread now", () => {
    render(<ThreadPage {...page()} />)
    const links = screen.getAllByRole("link", {
      name: 'hearing.write {"bill":"S.3141"}'
    })
    expect(links.length).toBeGreaterThan(0)
    links.forEach(link =>
      expect(link).toHaveAttribute(
        "href",
        "/submit-testimony?billId=S3141&court=194"
      )
    )
  })

  it("says whose summary it shows", () => {
    const { unmount } = render(<ThreadPage {...page()} />)
    const summary = screen.getByRole("region", { name: "thread.nav.summary" })
    expect(
      within(summary).getByText("It would raise primary care spending.")
    ).toBeInTheDocument()
    expect(
      within(summary).getByText(/thread\.summary\.of_now.*S\.3141/)
    ).toBeInTheDocument()
    unmount()

    render(
      <ThreadPage
        {...page({ summary: { billId: "S867", text: "As first filed." } })}
      />
    )
    expect(
      screen.getByText(/thread\.summary\.of_earlier \{"bill":"S\.867"/)
    ).toBeInTheDocument()
  })

  it("leaves out the summary where MAPLE has none", () => {
    render(<ThreadPage {...page({ summary: null })} />)
    expect(
      screen.queryByRole("region", { name: "thread.nav.summary" })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("link", { name: /thread\.nav\.summary/ })
    ).not.toBeInTheDocument()
  })

  it("draws a row for each bill number and says the same of each in words", () => {
    render(<ThreadPage {...page()} />)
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
    render(<ThreadPage {...page()} />)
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
    render(<ThreadPage {...page()} />)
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
    const alone: ThreadView = {
      ...thread,
      carriedBy: bill("S867"),
      later: [],
      links: [],
      stage: "hearing",
      testimony: []
    }
    render(
      <ThreadPage
        {...page({
          thread: alone,
          votes: [],
          chart: lineageChartOf(PRIMARY_CARE.slice(0, 1)),
          journey: []
        })}
      />
    )
    expect(screen.getByText("thread.votes.none")).toBeInTheDocument()
    expect(screen.getByText("thread.path.one_number")).toBeInTheDocument()
    expect(screen.getByText("thread.path.no_steps")).toBeInTheDocument()
    expect(screen.getByText("thread.testimony.none")).toBeInTheDocument()
    expect(screen.getByText("thread.bills.alone")).toBeInTheDocument()
    expect(
      screen.queryByRole("group", { name: "thread.picture.label" })
    ).not.toBeInTheDocument()
  })

  it("shows the testimony filed on any of its bill numbers", () => {
    render(<ThreadPage {...page()} />)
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
      <ThreadPage
        {...page({
          conference: {
            court: 194,
            id: "primary-care",
            name: "Primary care",
            status: "appointed"
          }
        })}
      />
    )
    expect(screen.getByRole("link", { name: "Primary care" })).toHaveAttribute(
      "href",
      "/conferences/194/primary-care"
    )
  })

  it("offers the hearing's record to search by bill number, where there is a transcript", () => {
    const { unmount } = render(<ThreadPage {...page()} />)
    expect(screen.getByText("thread.hearing.no_transcript")).toBeInTheDocument()
    unmount()

    const heard = page()
    render(
      <ThreadPage
        {...heard}
        hearing={{
          ...heard.hearing,
          transcripts: [{ video: 1, transcriptionId: "abc" }]
        }}
      />
    )
    expect(screen.getByRole("button", { name: "867" })).toBeInTheDocument()
  })

  it("lists each committee's report, and names the members where votes are recorded", () => {
    render(<ThreadPage {...page()} />)
    const reports = within(
      screen.getByRole("list", { name: "thread.reports.title" })
    )
    expect(
      reports.getByText(
        'thread.reports.line {"committee":"Joint Committee on Ponds","action":"Favorable"}'
      )
    ).toBeInTheDocument()
    expect(reports.getByText("thread.reports.no_vote")).toBeInTheDocument()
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

  it("counts the lobbying disclosures on each bill number that has any", async () => {
    render(<ThreadPage {...page()} />)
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
    render(<ThreadPage {...page()} />)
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
      "/issues/194/health-costs/5162/S867/compare?from=S867&to=S3116"
    )
  })

  it("has no text section where MAPLE lacks the texts", () => {
    render(<ThreadPage {...page({ texts: [] })} />)
    expect(
      screen.queryByRole("list", { name: "thread.nav.text" })
    ).not.toBeInTheDocument()
  })

  it("offers to follow the thread across all its bill numbers", () => {
    render(<ThreadPage {...page()} />)
    expect(
      screen.getByRole("button", {
        name: "follow S867 S3116 S3141 H5618 H5630"
      })
    ).toBeInTheDocument()
  })

  it("shows a synthesis as a draft, with what was read, and cites each sentence to the hearing", () => {
    render(
      <ThreadPage {...page({ synthesis: synthesisFor(194, 5162, "S867") })} />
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
    render(<ThreadPage {...page()} />)
    expect(
      screen.queryByRole("region", { name: "thread.nav.said" })
    ).not.toBeInTheDocument()
  })

  it("leads on to the hearing's other threads and back to the sub-issue", () => {
    render(<ThreadPage {...page()} />)
    const others = within(
      screen.getByRole("region", { name: "thread.others.title" })
    )
    expect(
      others.getByRole("link", { name: "Hospital pricing" })
    ).toHaveAttribute("href", "/issues/194/health-costs/5162/H1370")
    expect(
      others.getByRole("link", { name: 'thread.others.all {"count":41}' })
    ).toHaveAttribute("href", "/issues/194/health-costs/5162")
  })

  it("is reached through its part, where the issue goes by subjects", () => {
    render(
      <ThreadPage
        {...page({
          issue: { id: "housing", court: 194, name: null },
          part: { id: 5474, name: "Rent, landlords and tenants" }
        })}
      />
    )
    const trail = within(
      screen.getByRole("navigation", { name: "trail.label" })
    )
    expect(
      trail.getByRole("link", { name: "Rent, landlords and tenants" })
    ).toHaveAttribute("href", "/issues/194/housing/5474")
    const others = within(
      screen.getByRole("region", { name: /^thread\.others\.in_part/ })
    )
    expect(
      others.getByRole("link", { name: "Hospital pricing" })
    ).toHaveAttribute("href", "/issues/194/housing/5474/H1370")
    // The hearing is an event: the page of its record, not a part.
    for (const link of screen.getAllByRole("link"))
      expect(link.getAttribute("href")).not.toContain("/housing/5162")
  })
})
