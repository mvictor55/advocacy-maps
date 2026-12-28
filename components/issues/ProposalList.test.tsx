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
    fireEvent.click(screen.getByRole("button", { name: /standing\.law/ }))
    expect(rows().map(a => a.textContent)).toEqual(["Pond 50"])
    expect(screen.getByText(/list\.means\.law/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "list.clear" }))
    expect(rows()).toHaveLength(13)
  })

  it("offers no standing that nothing is at", () => {
    show(many(12))
    expect(screen.getByRole("button", { name: /standing\.law/ })).toBeDisabled()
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

  it("shows a long list a part at a time", () => {
    show(many(30))
    expect(rows()).toHaveLength(25)
    fireEvent.click(screen.getByRole("button", { name: /list\.more/ }))
    expect(rows()).toHaveLength(30)
  })
})
