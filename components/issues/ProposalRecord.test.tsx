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
      committee: "Revenue Committee",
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
  covers: "Homes.",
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

describe("the Legislature's box", () => {
  it("has the committee, the day, its topic, the bills and who filed them", () => {
    show()
    const legislature = box("record.box.title")
    expect(
      legislature.getByText(/record\.heard .*Revenue Committee/)
    ).toHaveTextContent('record.topic {"topic":"Housing"}')
    expect(
      legislature.getAllByRole("link").map(a => a.getAttribute("href"))
    ).toEqual([
      "https://malegislature.gov/Events/Hearings/Detail/5366",
      "https://malegislature.gov/Bills/194/H1",
      "https://malegislature.gov/Bills/194/S1"
    ])
    expect(legislature.getByText(/Ada Pond/)).toBeInTheDocument()
  })
})

describe("the places on MAPLE", () => {
  it("are each labeled by whose word they are", () => {
    show()
    const [taxes, housing] = box("record.places.title").getAllByRole("listitem")
    expect(within(taxes).getByRole("link")).toHaveAttribute(
      "href",
      "/issues/194/taxes"
    )
    expect(taxes).toHaveTextContent("record.from.committee")
    expect(taxes).toHaveTextContent("record.why.committee")
    expect(within(housing).getByRole("link")).toHaveAttribute(
      "href",
      "/issues/194/housing/5240"
    )
    expect(housing).toHaveTextContent("record.from.ai")
    expect(housing).toHaveTextContent("Homes.")
  })

  it("has every sub-issue, and says which a person checked", () => {
    show({}, [
      homes,
      { ...homes, issue: "taxes", id: 5458, name: "Property", checked: true }
    ])
    const items = box("record.places.title").getAllByRole("listitem")
    expect(items).toHaveLength(3)
    expect(items[1]).toHaveTextContent("record.from.ai")
    expect(items[1]).not.toHaveTextContent("record.from.ai_checked")
    expect(items[2]).toHaveTextContent("record.from.ai_checked")
  })

  it("has the issue of the committee that has it, before any hearing", () => {
    show({
      hearings: [],
      sentTo: { committee: "Revenue Committee", date: null },
      committeeCode: "J26"
    })
    const [taxes] = box("record.places.title").getAllByRole("listitem")
    expect(taxes).toHaveTextContent(
      'record.why.committee {"committee":"Revenue Committee"}'
    )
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
    show({}, [{ ...homes, id: null, name: null, covers: null }])
    expect(screen.getByText("record.why.unsorted")).toBeInTheDocument()
    expect(screen.queryByText(/record\.from\.ai/)).toBeNull()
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
    expect(screen.queryByText(/record\.from\.ai/)).toBeNull()
  })
})
