import "@testing-library/jest-dom"
import { fireEvent, render, screen, within } from "@testing-library/react"
import { ONE_PERSON, subIssueOf } from "../../functions/src/shared"
import { ProposalList } from "./ProposalList"
import type { Proposal } from "./proposals"
import type { RecordHearings } from "./record"
import { aProposal } from "./proposal.fixture"

const replace = jest.fn()
let query: Record<string, string> = {}
jest.mock("next/router", () => ({
  useRouter: () => ({ query, isReady: true, pathname: "/issues", replace })
}))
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
  fetchTranscriptionData: jest.fn()
}))

type Over = Omit<Parameters<typeof aProposal>[0], "id">
const proposal = (n: number, over: Over = {}) =>
  aProposal({ id: `H${n}`, title: `An Act relative to pond ${n}`, ...over })

const many = (count: number, over: Over = {}) =>
  Array.from({ length: count }, (_, i) => proposal(i + 1, over))

const show = (proposals: Proposal[]) =>
  render(
    <ProposalList court={194} issueKey="environment" proposals={proposals} />
  )
const rows = () =>
  within(screen.getByRole("list", { name: "list.label" }))
    .getAllByRole("link")
    // Not those to its sub-issues.
    .filter(a => a.getAttribute("href")!.includes("/proposals/"))

// The session runs until January 5, 2027; the pages change when it is over.
const during = Date.parse("2026-10-01T12:00:00-04:00")
const after = Date.parse("2027-02-22T12:00:00-05:00")
const clock = jest.spyOn(Date, "now")
beforeEach(() => clock.mockReturnValue(during))
afterAll(() => clock.mockRestore())

describe("ProposalList", () => {
  beforeEach(() => {
    query = {}
    replace.mockClear()
  })

  it("lists a few proposals plainly, each opening its page", () => {
    show(many(3))
    expect(rows().map(a => [a.textContent, a.getAttribute("href")])).toEqual([
      ["Pond 1", "/issues/194/proposals/H1"],
      ["Pond 2", "/issues/194/proposals/H2"],
      ["Pond 3", "/issues/194/proposals/H3"]
    ])
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument()
  })

  it("narrows a long list by where the proposals stand", () => {
    show([...many(12), proposal(50, { stage: "law" })])
    fireEvent.click(
      screen.getByRole("button", { name: /billStatus:group\.law/ })
    )
    expect(rows().map(a => a.textContent)).toEqual(["Pond 50"])
    expect(screen.getByText(/list\.means\.law/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "list.clear" }))
    expect(rows()).toHaveLength(13)
  })

  it("has no counts where every proposal is at the same step", () => {
    show(many(12, { stage: "filed" }))
    expect(screen.getByRole("searchbox")).toBeInTheDocument()
    expect(
      screen.queryByRole("group", { name: "list.standing_label" })
    ).not.toBeInTheDocument()
  })

  it("offers no standing that nothing is at", () => {
    show([...many(12), proposal(50, { stage: "reported" })])
    expect(
      screen.getByRole("button", { name: /billStatus:group\.law/ })
    ).toBeDisabled()
  })

  it("names the petitions with no known result only where there are some", () => {
    const { unmount } = show([...many(12), proposal(50, { stage: "law" })])
    expect(
      screen.queryByRole("button", { name: /billStatus:group\.petition/ })
    ).not.toBeInTheDocument()
    unmount()
    show([...many(12), proposal(50, { end: "noResult" })])
    fireEvent.click(
      screen.getByRole("button", { name: /billStatus:group\.petition/ })
    )
    expect(rows().map(a => a.textContent)).toEqual(["Pond 50"])
    expect(screen.getByText(/list\.means\.petition/)).toBeInTheDocument()
    expect(screen.getByText("billStatus:stage.noResult")).toBeInTheDocument()
  })

  it("opens on statewide proposals, and keeps the local ones a tap away", () => {
    show([...many(10), proposal(50, { local: true })])
    expect(rows()).toHaveLength(10)
    fireEvent.click(screen.getByRole("button", { name: /place\.local/ }))
    expect(rows().map(a => a.textContent)).toEqual(["Pond 50"])
  })

  it("asks nothing about place where every proposal is local, or none is", () => {
    show(many(12, { local: true }))
    expect(rows()).toHaveLength(12)
    expect(
      screen.queryByRole("button", { name: /place\.local/ })
    ).not.toBeInTheDocument()
  })

  it("searches, and points to matches on the other side", () => {
    show([
      ...many(10),
      proposal(50, { local: true, title: "An Act about the docks" })
    ])
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "docks" }
    })
    expect(screen.getByText(/list\.empty/)).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole("button", { name: /list\.elsewhere\.local/ })
    )
    expect(rows().map(a => a.textContent)).toEqual(["About the docks"])
  })

  it("opens as its address says", () => {
    query = { at: "law", find: "pond" }
    show([...many(12), proposal(50, { stage: "law" })])
    expect(screen.getByRole("searchbox")).toHaveValue("pond")
    expect(rows().map(a => a.textContent)).toEqual(["Pond 50"])
  })

  it("opens a proposal no committee has heard on its page too", () => {
    show([proposal(7, { hearingId: null, hearings: [], stage: "filed" })])
    expect(rows()[0]).toHaveAttribute("href", "/issues/194/proposals/H7")
    expect(
      screen.getByText("billStatus:waiting.inCommittee")
    ).toBeInTheDocument()
  })

  it("says what is left undecided when the session ends never was decided", () => {
    clock.mockReturnValue(after)
    show([...many(12), proposal(50, { stage: "law" })])
    expect(screen.getAllByText("billStatus:over.heard")).toHaveLength(12)
    fireEvent.click(screen.getByRole("button", { name: /over\.waiting/ }))
    expect(screen.getByText(/list\.means_over\.waiting/)).toBeInTheDocument()
  })

  describe("where a proposal's bills fared differently", () => {
    const child = proposal(1744, {
      numbers: ["H1744", "S1196"],
      billId: "S1196",
      stage: "reported",
      bills: [{ id: "H1744", stage: "hearing", end: "study" }, { id: "S1196" }]
    })

    it("says what happened to each", () => {
      show([child])
      const row = screen.getByRole("listitem")
      expect(row).toHaveTextContent("H.1744, S.1196")
      expect(row).toHaveTextContent(
        /S\.1196 billStatus:short\.reported.* · H\.1744 billStatus:short\.study/
      )
    })

    it("finds it under either status, and says the counts are of bills", () => {
      show([...many(12), child])
      const at = (name: RegExp) => screen.getByRole("button", { name })
      expect(at(/^13/)).toBeInTheDocument()
      expect(screen.getByText("list.counts_bills")).toBeInTheDocument()
      for (const name of [/group\.advanced/, /group\.aside/]) {
        expect(at(name)).toHaveTextContent(/^1/)
        fireEvent.click(at(name))
        expect(rows().map(a => a.textContent)).toEqual(["Pond 1744"])
        fireEvent.click(screen.getByRole("button", { name: "list.clear" }))
      }
    })
  })

  it("folds under an idea the versions before it, and does not count them", () => {
    const earlier = [
      { id: "S2561", title: "Phones", numbers: ["S2561"], testimony: 0 },
      { id: "S2549", title: "Phones", numbers: ["S2549"], testimony: 0 }
    ]
    show([proposal(3315, { earlier })])
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(1)
    const fold = screen
      .getByText('list.earlier {"count":2}')
      .closest("details")!
    expect(fold).not.toHaveAttribute("open")
    expect(
      within(fold)
        .getAllByRole("link", { hidden: true })
        .map(a => a.getAttribute("href"))
    ).toEqual(["/issues/194/proposals/S2561", "/issues/194/proposals/S2549"])
  })

  it("shows a long list a part at a time", () => {
    show(many(30))
    expect(rows()).toHaveLength(25)
    fireEvent.click(screen.getByRole("button", { name: /list\.more/ }))
    expect(rows()).toHaveLength(30)
  })
})

describe("ProposalList, in an issue that shows the record", () => {
  beforeEach(() => {
    query = {}
    replace.mockClear()
  })
  const day = Date.UTC(2025, 8, 15, 14)
  const record: RecordHearings = {
    1: {
      startsAt: day,
      committee: "Revenue Committee",
      code: "J26",
      topic: "Housing"
    },
    2: {
      startsAt: day,
      committee: "Judiciary Committee",
      code: "J19",
      topic: null
    }
  }
  // Two of Taxes' own, one about housing and one about energy that the
  // Revenue committee heard, and one nobody has heard or sorted.
  const taxes = [
    proposal(1, { heardBy: [1, 2], under: [{ issue: "taxes", part: 5306 }] }),
    proposal(2, { heardBy: [2], under: [{ issue: "taxes", part: 5306 }] }),
    proposal(3, { heardBy: [1], under: [{ issue: "housing", part: 5240 }] }),
    proposal(4, { heardBy: [1], under: [{ issue: "energy", part: 5445 }] }),
    proposal(5, {
      heardBy: [],
      sentTo: { committee: "Revenue Committee", date: "2025-02-27T10:00:00" },
      under: [{ issue: "taxes", part: null }]
    }),
    ...Array.from({ length: 6 }, (_, i) =>
      proposal(10 + i, {
        heardBy: [1],
        under: [{ issue: "taxes", part: 5306 }]
      })
    )
  ]
  const list = (over = {}) =>
    render(
      <ProposalList
        court={194}
        issueKey="taxes"
        proposals={taxes}
        record={record}
        {...over}
      />
    )
  const row = (name: string) =>
    screen.getByRole("link", { name }).closest("li")!

  const lead = () => screen.queryByText(/record\.lead/)

  it("says once, over the list, what is true of its rows", () => {
    list()
    expect(screen.getAllByText(/record\.lead/)).toHaveLength(1)
    expect(lead()).toHaveTextContent(
      'record.lead.sub_issues record.lead.hearings record.lead.usual {"committee":"Revenue Committee"}'
    )
    // It comes before the list.
    expect(
      lead()!.compareDocumentPosition(
        screen.getByRole("list", { name: "list.label" })
      )
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    expect(screen.queryByText(/record\.(from|here|topic)/)).toBeNull()
  })

  it("names a committee in a row only where it is another than most", () => {
    list()
    const both = row("Pond 1")
    expect(both).toHaveTextContent(
      'record.usual.heard {"date":"Sept. 15, 2025"}'
    )
    expect(both).toHaveTextContent(
      'record.heard {"committee":"Judiciary Committee","date":"Sept. 15, 2025"}'
    )
    expect(row("Pond 3")).not.toHaveTextContent("Committee")
    // Sent to it, and not heard.
    expect(row("Pond 5")).toHaveTextContent(
      'record.usual.sent {"date":"Feb. 27, 2025"}'
    )
    expect(row("Pond 5")).toHaveTextContent("record.sub_issues_none")
  })

  it("names every committee where no one of them has most of the list", () => {
    const sent = {
      heardBy: [],
      sentTo: { committee: "Housing Committee", date: null }
    }
    list({ proposals: [taxes[1], taxes[2], { ...taxes[3], ...sent }] })
    expect(lead()).not.toHaveTextContent("record.lead.usual")
    expect(row("Pond 2")).toHaveTextContent('"Judiciary Committee"')
    expect(row("Pond 3")).toHaveTextContent('"Revenue Committee"')
    expect(row("Pond 4")).toHaveTextContent(
      'record.sent_undated {"committee":"Housing Committee"}'
    )
  })

  it("says so where no committee is on record, rather than let it seem to be the usual one", () => {
    const none = { ...taxes[0], heardBy: [], sentTo: null }
    const { unmount } = list({ proposals: [none, ...taxes.slice(5)] })
    expect(row("Pond 1")).toHaveTextContent("record.usual.none")
    unmount()
    list({ proposals: [none] })
    expect(row("Pond 1")).not.toHaveTextContent("record.usual.none")
  })

  it("has a committee's hearings in one line, each day once", () => {
    const later = { ...record[1], startsAt: day + 86400000, topic: "Energy" }
    list({
      record: { 1: record[1], 3: { ...record[1], topic: null }, 4: later },
      proposals: [{ ...taxes[0], heardBy: [1, 3, 4] }]
    })
    expect(within(row("Pond 1")).getAllByText(/record\.heard/)).toHaveLength(1)
    expect(row("Pond 1")).toHaveTextContent(
      '"date":"Sept. 15, 2025 and Sept. 16, 2025"'
    )
  })

  it("goes by the list as it is narrowed", () => {
    query = { heard: "other" }
    list()
    expect(lead()).toHaveTextContent(
      'record.lead.usual {"committee":"Judiciary Committee"}'
    )
    expect(row("Pond 1")).toHaveTextContent('"Revenue Committee"')
    expect(row("Pond 2")).not.toHaveTextContent("Committee")
  })

  it("links each sub-issue, and names its issue where that is another", () => {
    list()
    const { name } = subIssueOf(5240)!
    expect(within(row("Pond 3")).getByRole("link", { name })).toHaveAttribute(
      "href",
      "/issues/194/housing/5240"
    )
    expect(row("Pond 3")).toHaveTextContent(
      `record.sub_issues {"count":1} ${name} (catalog.issues.housing).`
    )
    expect(row("Pond 4")).toHaveTextContent("(catalog.issues.energy)")
    expect(row("Pond 1")).not.toHaveTextContent("(catalog.issues.taxes)")
  })

  it("shows every sub-issue alike, and says which a person checked", () => {
    const under = [
      { issue: "taxes", part: 5306, checked: true },
      { issue: "housing", part: 5240 }
    ] satisfies Proposal["under"]
    const { unmount } = list({ proposals: [{ ...taxes[0], under }] })
    const named = under.map(({ part }) => subIssueOf(part)!.name)
    expect(row("Pond 1")).toHaveTextContent(
      `record.sub_issues {"count":2} ${named[0]} record.checked_one; ${named[1]} (catalog.issues.housing).`
    )
    unmount()
    // On a sub-issue's own page, the others.
    list({ inPart: 5306, proposals: [{ ...taxes[0], under }] })
    expect(row("Pond 1")).toHaveTextContent(
      `record.checked_here record.also_under {"count":1} ${named[1]} (catalog.issues.housing).`
    )
  })

  it("labels a town's own request and a bill about one person", () => {
    const person = { issue: "taxes", part: ONE_PERSON } as const
    query = { sorted: "one-person" }
    list({
      proposals: [
        { ...taxes[0], homeRule: true, under: [person] },
        { ...taxes[1], homeRule: true }
      ]
    })
    expect(row("Pond 1")).toHaveTextContent("label.home_rule.name")
    expect(row("Pond 1")).toHaveTextContent("label.one_person.name")
    expect(row("Pond 1")).not.toHaveTextContent("record.sub_issues")
    // The list is narrowed to those about one person.
    expect(rows().map(a => a.textContent)).toEqual(["Pond 1"])
  })

  it("says that one is here because a person chose it, and nothing of the usual reasons", () => {
    const [one, two] = taxes
    list({
      proposals: [
        { ...one, byCommittee: true },
        { ...two, chosen: true, under: [{ issue: "energy", part: 5445 }] }
      ]
    })
    expect(row("Pond 1")).not.toHaveTextContent("record.here")
    expect(row("Pond 2")).toHaveTextContent("record.here_chosen")
  })

  it("names the other issues the record puts one in, on any issue's page", () => {
    const also: Proposal = { ...taxes[2], also: ["taxes"] }
    const shown = () => {
      expect(
        within(row("Pond 3")).getByRole("link", {
          name: "catalog.issues.taxes"
        })
      ).toHaveAttribute("href", "/issues/194/taxes")
      expect(row("Pond 3")).toHaveTextContent("record.also_in")
      expect(row("Pond 3")).toHaveTextContent("record.from.committee")
    }
    const { unmount } = list({
      issueKey: "housing",
      record: null,
      proposals: [also]
    })
    shown()
    unmount()
    list({ issueKey: "housing", inPart: 5240, proposals: [also] })
    shown()
    // The page is the part's, which its rows need not name.
    expect(row("Pond 3")).not.toHaveTextContent("record.sub_issues")
  })

  it("narrows by who heard them", () => {
    list()
    const pick = screen.getByRole("combobox", { name: "record.filter.label" })
    expect(
      within(pick)
        .getAllByRole("option")
        .map(o => o.getAttribute("value"))
    ).toEqual(["", "J26", "other", "none"])
    fireEvent.change(pick, { target: { value: "other" } })
    expect(rows().map(a => a.textContent)).toEqual(["Pond 1", "Pond 2"])
    fireEvent.change(pick, { target: { value: "none" } })
    expect(rows().map(a => a.textContent)).toEqual(["Pond 5"])
  })

  it("opens on what has another issue's sub-issues, from the address", () => {
    query = { sorted: "housing" }
    list()
    expect(screen.getByRole("link", { name: "Pond 3" })).toBeInTheDocument()
    expect(screen.queryByRole("link", { name: "Pond 1" })).toBeNull()
    expect(screen.getByRole("status")).toHaveTextContent(
      'record.showing {"issue":"catalog.issues.housing"}'
    )
    fireEvent.click(screen.getByRole("button", { name: "list.clear" }))
    expect(screen.getByRole("link", { name: "Pond 1" })).toBeInTheDocument()
  })
})
