import "@testing-library/jest-dom"
import { render } from "@testing-library/react"
import { TopicsFromAddress, useBillRefinements } from "./useBillRefinements"

// The sessions the filter by issue covers: none while its flag is off
// (IssueFilterContext.tsx).
let mockPlaced: number[] = []
jest.mock("./IssueFilterContext", () => ({
  useIssueFilter: () => ({ placed: mockPlaced, parts: null })
}))
jest.mock("./IssueFilter", () => ({ SubjectFilters: () => null }))

jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))

// The filters as the panel is asked to draw them.
const mockUseRefinements = jest.fn(
  (_props: {
    hierarchicalMenuProps?: { attributes: string[] }
    refinementProps: { attribute: string }[]
    leadingFilters?: unknown
  }) => ({ options: null, show: null })
)
jest.mock("../useRefinements", () => ({
  useRefinements: (props: Parameters<typeof mockUseRefinements>[0]) =>
    mockUseRefinements(props)
}))

// The Topics filter itself: what it is asked to filter by.
const mockTopicsFilter = jest.fn((_props: { attributes: string[] }) => ({
  levels: []
}))
jest.mock("../HierarchicalMenuWidget", () => ({
  useMultiselectHierarchicalMenu: (props: { attributes: string[] }) =>
    mockTopicsFilter(props)
}))

const topics = { attributes: ["topics.lvl0", "topics.lvl1"] }
const others = [
  "court",
  "currentCommittee",
  "legislationType",
  "city",
  "primarySponsor",
  "cosponsors"
]

const Panel = () => {
  useBillRefinements()
  return null
}

/** What the last drawing of the filter panel was asked for. */
const asked = () =>
  mockUseRefinements.mock.calls[mockUseRefinements.mock.calls.length - 1][0]

describe("the Topics filter in bill search", () => {
  afterEach(() => {
    mockPlaced = []
    mockUseRefinements.mockClear()
    mockTopicsFilter.mockClear()
  })

  it("is in the filter panel, as it was, until there is a filter by issue", () => {
    const { container } = render(
      <>
        <Panel />
        <TopicsFromAddress />
      </>
    )
    expect(asked().hierarchicalMenuProps).toEqual(topics)
    expect(asked().refinementProps.map(p => p.attribute)).toEqual(others)
    expect(asked().leadingFilters).toBeFalsy()
    // The panel's own filter reads the address; no second one is added.
    expect(mockTopicsFilter).not.toHaveBeenCalled()
    expect(container).toBeEmptyDOMElement()
  })

  it("makes way for the filter by issue, and the other filters stay", () => {
    mockPlaced = [194]
    render(<Panel />)
    expect(asked().hierarchicalMenuProps).toBeUndefined()
    expect(asked().leadingFilters).toBeTruthy()
    expect(asked().refinementProps.map(p => p.attribute)).toEqual(others)
  })

  it("still reads a topic chosen in the address then, and draws nothing", () => {
    mockPlaced = [194]
    const { container } = render(<TopicsFromAddress />)
    expect(mockTopicsFilter).toHaveBeenCalledWith(topics)
    expect(container).toBeEmptyDOMElement()
  })
})
