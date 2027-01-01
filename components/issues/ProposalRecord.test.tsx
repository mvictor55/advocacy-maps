import "@testing-library/jest-dom"
import { render, screen, within } from "@testing-library/react"
import type { Label } from "./Labels"
import type { ProposalPart } from "./loadProposal"
import { ProposalRecord, ProposalRecordRead } from "./ProposalRecord"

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

const record: ProposalRecordRead = {
  hearings: [
    {
      id: 5366,
      startsAt: Date.UTC(2025, 8, 15, 14),
      committee: "Joint Committee on Revenue",
      code: "J26",
      topic: "Housing"
    }
  ],
  sentTo: null,
  committeeCode: null,
  bills: [
    { id: "H1", sponsor: "Ada Pond" },
    { id: "S1", sponsor: null }
  ],
  chosen: []
}
const homes = {
  issue: "housing",
  id: 5240,
  name: "Affordable homes",
  checked: false
} as const
const show = (
  over: Partial<ProposalRecordRead> = {},
  parts: ProposalPart[] = [homes],
  labels: Label[] = []
) =>
  render(
    <ProposalRecord
      court={194}
      parts={parts}
      labels={labels}
      billId="H1"
      name="An Act on homes"
      record={{ ...record, ...over }}
    />
  )
const box = (name: string) => within(screen.getByRole("region", { name }))
const entries = () => box("record.places.title").getAllByRole("listitem")
const linksIn = (entry: HTMLElement) =>
  within(entry)
    .getAllByRole("link")
    .map(a => a.getAttribute("href"))

const heardBy = (id: number, committee: string, code: string) => ({
  id,
  startsAt: Date.UTC(2025, 8, 15 + id, 14),
  committee,
  code,
  topic: null
})
const revenue = (id: number) => heardBy(id, "Joint Committee on Revenue", "J26")
const housing = (id: number) => heardBy(id, "Joint Committee on Housing", "J28")

describe("the Legislature's box", () => {
  it("has the committee, the day, its topic, the bills and who filed them", () => {
    show()
    const legislature = box("record.box.title")
    expect(
      legislature.getByText(/record\.heard .*Joint Committee on Revenue/)
    ).toHaveTextContent('record.topic {"topic":"Housing"}')
    expect(
      legislature.getAllByRole("link").map(a => a.getAttribute("href"))
    ).toEqual([
      "https://malegislature.gov/Events/Hearings/Detail/5366",
      "https://malegislature.gov/Bills/194/H1",
      "https://malegislature.gov/Bills/194/S1"
    ])
    expect(legislature.getByText(/Ada Pond/)).toBeInTheDocument()
    expect(legislature.getByText("record.box.bills")).toBeInTheDocument()
  })

  it("is headed by the bill numbers alone where nobody is listed as filing one", () => {
    show({ bills: [{ id: "H1", sponsor: null }] })
    const legislature = box("record.box.title")
    expect(legislature.getByText("record.box.bills_only")).toBeInTheDocument()
    expect(legislature.queryByText("record.box.bills")).toBeNull()
  })

  it('gives the committee\'s full name once, then says "the committee"', () => {
    show({
      hearings: [revenue(1), revenue(2)],
      bills: [{ id: "H1", sponsor: "Joint Committee on Revenue" }]
    })
    expect(screen.getAllByText(/Joint Committee on Revenue/)).toHaveLength(1)
    expect(
      screen.getByText(/record\.heard .*"record\.committee_again"/)
    ).toBeInTheDocument()
    expect(screen.getByText("record.box.sponsor_committee")).toBeInTheDocument()
  })

  it("keeps two committees apart by a short name, after the full ones", () => {
    show({ hearings: [revenue(1), housing(2), revenue(3)] }, [])
    const lines = screen.getAllByText(/record\.heard/)
    expect(
      lines.map(line => /"committee":"([^"]+)"/.exec(line.textContent!)![1])
    ).toEqual([
      "Joint Committee on Revenue",
      "Joint Committee on Housing",
      "Revenue Committee"
    ])
    expect(entries().map(entry => entry.textContent)).toEqual([
      expect.stringContaining(
        'record.why.committee {"committee":"Revenue Committee"}'
      ),
      expect.stringContaining(
        'record.why.committee {"committee":"Housing Committee"}'
      )
    ])
  })
})

describe("the places on MAPLE", () => {
  const sameIssue = { ...homes, id: 5367, name: "Zoning" } as const
  const again = '{"committee":"record.committee_again"}'

  it("are one entry for one issue, which says once who decided what", () => {
    show({ hearings: [housing(1)] })
    const [only, ...others] = entries()
    expect(others).toEqual([])
    expect(only.textContent).toBe(
      "catalog.issues.housing › Affordable homes" +
        `record.why.committee ${again} ` +
        'record.why.sub_issues {"count":1} record.why.unchecked'
    )
    expect(linksIn(only)).toEqual([
      "/issues/194/housing",
      "/issues/194/housing/5240"
    ])
  })

  it("are a second entry only for a different issue", () => {
    show()
    const [taxes, housing, ...others] = entries()
    expect(others).toEqual([])
    expect(taxes.textContent).toBe(
      `catalog.issues.taxesrecord.why.committee ${again} record.why.unchecked`
    )
    expect(linksIn(taxes)).toEqual(["/issues/194/taxes"])
    expect(housing.textContent).toBe(
      "catalog.issues.housing › Affordable homes" +
        'record.why.sub_issues {"count":1} record.why.unchecked'
    )
  })

  it("have two sub-issues of one issue in the same entry", () => {
    show({ hearings: [housing(1)] }, [homes, sameIssue])
    const [only, ...others] = entries()
    expect(others).toEqual([])
    expect(only.textContent).toBe(
      "catalog.issues.housing › Affordable homes; Zoning" +
        `record.why.committee ${again} ` +
        'record.why.sub_issues {"count":2} record.why.unchecked'
    )
    expect(linksIn(only)).toEqual([
      "/issues/194/housing",
      "/issues/194/housing/5240",
      "/issues/194/housing/5367"
    ])
  })

  it("have the issue of the committee that has it, before any hearing", () => {
    show({
      hearings: [],
      sentTo: { committee: "Joint Committee on Revenue", date: null },
      committeeCode: "J26"
    })
    expect(
      screen.getByText(
        'record.sent_undated {"committee":"Joint Committee on Revenue"}'
      )
    ).toBeInTheDocument()
    const [taxes, housing] = entries()
    expect(taxes).toHaveTextContent(`record.why.committee ${again}`)
    expect(housing).not.toHaveTextContent("record.why.committee")
  })

  it("have only the sub-issue's issue where no committee is on record", () => {
    show({ hearings: [] })
    expect(screen.getByText("record.box.no_hearing")).toBeInTheDocument()
    expect(entries().map(entry => entry.textContent)).toEqual([
      "catalog.issues.housing › Affordable homes" +
        'record.why.sub_issues {"count":1} record.why.unchecked'
    ])
  })

  it("say what a person checked, and what nobody did", () => {
    const checked = { ...homes, checked: true }
    const said = () => entries().map(entry => entry.textContent)
    const { unmount } = show({ hearings: [] }, [checked])
    expect(said()).toEqual([expect.stringMatching(/record\.why\.checked$/)])
    unmount()
    // The match of a committee to an issue is never checked.
    const both = show({ hearings: [housing(1)] }, [checked])
    expect(said()).toEqual([
      expect.stringMatching(/record\.why\.checked_sub_issues \{"count":1\}$/)
    ])
    both.unmount()
    show({ hearings: [] }, [checked, sameIssue])
    expect(said()).toEqual([
      expect.stringMatching(
        /record\.why\.checked_some \{"subIssues":"Affordable homes"\}$/
      )
    ])
  })

  it("say that a person chose one, and claim nothing of AI for it", () => {
    show({ hearings: [], chosen: ["taxes"] }, [])
    expect(entries().map(entry => entry.textContent)).toEqual([
      "catalog.issues.taxesrecord.why.chosen"
    ])
  })

  it("says what each label means, and whether a rule or AI put it there", () => {
    show({}, [], ["home_rule", "one_person"])
    const [homeRule, person] = box("record.places.title").getAllByRole("term")
    expect(homeRule).toHaveTextContent("label.home_rule.name")
    expect(homeRule).toHaveTextContent("record.from.rule")
    expect(person).toHaveTextContent("label.one_person.name")
    expect(person).toHaveTextContent("record.from.ai")
    expect(screen.getByText("label.home_rule.means")).toBeInTheDocument()
  })

  it("claims no sorting for one not sorted yet", () => {
    show({}, [{ ...homes, id: null, name: null }])
    expect(entries()[1]).toHaveTextContent("sub_issue.unsorted.name")
    expect(screen.queryByText(/record\.why\.sub_issues/)).toBeNull()
  })

  it("says nothing under one not sorted yet that no committee has", () => {
    show({ hearings: [] }, [{ ...homes, id: null, name: null }])
    expect(entries().map(entry => entry.innerHTML)).toEqual([
      expect.not.stringContaining("<p>")
    ])
  })

  it("has a way to report a wrong one, with the proposal's name and address", () => {
    show()
    const link = screen.getByRole("link", { name: "record.places.report" })
    const url = new URL(link.getAttribute("href")!)
    expect(url.protocol).toBe("mailto:")
    expect(url.searchParams.get("body")).toMatch(
      /^An Act on homes\n.*\/issues\/194\/proposals\/H1/
    )
  })
})

describe("a proposal in no issue", () => {
  it("still has the Legislature's record, and says it is in none", () => {
    render(
      <ProposalRecord
        court={194}
        parts={[]}
        labels={[]}
        billId="H1"
        name="An Act on homes"
        record={{ ...record, hearings: [] }}
      />
    )
    expect(box("record.box.title").getByText(/Ada Pond/)).toBeInTheDocument()
    expect(screen.getByText("record.places.none")).toBeInTheDocument()
    expect(screen.queryByText(/record\.why/)).toBeNull()
  })
})
