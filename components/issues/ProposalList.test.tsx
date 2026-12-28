import "@testing-library/jest-dom"
import { fireEvent, render, screen, within } from "@testing-library/react"
import { ProposalList } from "./ProposalList"
import type { Proposal } from "./proposals"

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

const proposal = (n: number, over: Partial<Proposal> = {}): Proposal => ({
  id: `H${n}`,
  hearingId: 1,
  billId: `H${n}`,
  title: `An Act relative to pond ${n}`,
  heardAs: [],
  numbers: [`H${n}`],
  heardCount: 1,
  hearings: [1],
  stage: "hearing",
  end: null,
  local: false,
  last: "",
  testimony: 0,
  cosigns: 0,
  ...over
})

const many = (count: number, over: Partial<Proposal> = {}) =>
  Array.from({ length: count }, (_, i) => proposal(i + 1, over))

const show = (proposals: Proposal[]) =>
  render(
    <ProposalList court={194} issueKey="environment" proposals={proposals} />
  )
const rows = () =>
  within(screen.getByRole("list", { name: "list.label" })).getAllByRole("link")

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
      ["Pond 1", "/issues/194/environment/1/H1"],
      ["Pond 2", "/issues/194/environment/1/H2"],
      ["Pond 3", "/issues/194/environment/1/H3"]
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

  it("opens a proposal no committee has heard on its bill's page", () => {
    show([proposal(7, { hearingId: null, hearings: [], stage: "filed" })])
    expect(rows()[0]).toHaveAttribute("href", "/bills/194/H7")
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

  it("shows a long list a part at a time", () => {
    show(many(30))
    expect(rows()).toHaveLength(25)
    fireEvent.click(screen.getByRole("button", { name: /list\.more/ }))
    expect(rows()).toHaveLength(30)
  })
})
