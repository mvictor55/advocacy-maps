import type { IssueKey } from "../getStarted/issues"
import "@testing-library/jest-dom"
import { render, screen, within } from "@testing-library/react"
import { hasRecord, ThreadRecord, ThreadRecordRead } from "./ThreadRecord"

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

const record: ThreadRecordRead = {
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
  bills: [
    { id: "H1", sponsor: "Ada Pond" },
    { id: "S1", sponsor: null }
  ],
  latest: { date: "2026-03-02T10:00:00", action: "Accompanied H9" },
  chosen: [],
  checked: false
}
const show = (
  over: Partial<ThreadRecordRead> = {},
  part: number | null = 5240
) =>
  render(
    <ThreadRecord
      court={194}
      issue="housing"
      part={{
        id: part,
        name: part ? "Affordable homes" : null,
        covers: "Homes."
      }}
      billId="H1"
      name="An Act on homes"
      record={{ ...record, ...over }}
    />
  )
const box = (name: string) => within(screen.getByRole("region", { name }))

describe("the Legislature's box", () => {
  it("has the committee, the day, its topic, the bills, who filed them and the latest action", () => {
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
    expect(legislature.getByText(/March 2, 2026/)).toHaveTextContent(
      "“Accompanied H9”"
    )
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
    expect(taxes).toHaveTextContent("record.from.record")
    expect(within(housing).getByRole("link")).toHaveAttribute(
      "href",
      "/issues/194/housing/5240"
    )
    expect(housing).toHaveTextContent("record.from.maple")
    expect(housing).toHaveTextContent('record.why.sorted_covers {"covers"')
  })

  it("never says a person checked one that nobody did", () => {
    const { rerender } = show()
    expect(screen.getByText(/record\.places\.unchecked/)).toBeInTheDocument()
    expect(screen.queryByText(/record\.places\.checked/)).toBeNull()
    rerender(<div />)
    show({ checked: true })
    expect(screen.getByText(/record\.places\.checked/)).toBeInTheDocument()
  })

  it("claims no sorting for one not sorted yet", () => {
    show({}, null)
    expect(screen.getByText("record.why.unsorted")).toBeInTheDocument()
    expect(screen.queryByText(/record\.places\.(un)?checked/)).toBeNull()
  })

  it("has a way to report a wrong one, with the proposal's name and address", () => {
    show()
    const link = screen.getByRole("link", { name: "record.places.report" })
    const url = new URL(link.getAttribute("href")!)
    expect(url.protocol).toBe("mailto:")
    expect(url.searchParams.get("body")).toMatch(
      /^An Act on homes\n.*\/issues\/194\/housing\/5240\/H1/
    )
  })
})

it("shows the boxes where any issue a proposal is in shows the record", () => {
  expect(hasRecord(record, "energy", 1)).toBe(true)
  const none = { hearings: [], chosen: [] }
  expect(hasRecord(none, "no-issue" as IssueKey, 1)).toBe(false)
  expect(hasRecord({ hearings: [], chosen: [] }, "housing", 1)).toBe(true)
})
