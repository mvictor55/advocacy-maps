import "@testing-library/jest-dom"
import { render } from "@testing-library/react"
import { TopicsFromAddress, useBillRefinements } from "./useBillRefinements"

const baseFlags = { issuePages: false, issuesEverywhere: false }
// Tests that turn a flag on set it here; it is put back after each test.
const mockFlags: Record<string, boolean> = { ...baseFlags }
jest.mock("components/featureFlags", () => ({
  useFlags: () => mockFlags
}))

jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))

// The filters as the panel is asked to draw them.
const mockUseRefinements = jest.fn(
  (_props: {
    hierarchicalMenuProps?: { attributes: string[] }
    refinementProps: { attribute: string }[]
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
    Object.assign(mockFlags, baseFlags)
    mockUseRefinements.mockClear()
    mockTopicsFilter.mockClear()
  })

  it("is in the filter panel, as it was, unless the issues stand in for the topic tags", () => {
    for (const flags of [
      baseFlags,
      { issuePages: true, issuesEverywhere: false },
      { issuePages: false, issuesEverywhere: true }
    ]) {
      Object.assign(mockFlags, flags)
      const { container, unmount } = render(
        <>
          <Panel />
          <TopicsFromAddress />
        </>
      )
      expect(asked().hierarchicalMenuProps).toEqual(topics)
      expect(asked().refinementProps.map(p => p.attribute)).toEqual(others)
      // The panel's own filter reads the address; no second one is added.
      expect(mockTopicsFilter).not.toHaveBeenCalled()
      expect(container).toBeEmptyDOMElement()
      unmount()
    }
  })

  it("is left out of the panel where the issues stand in, and the other filters stay", () => {
    Object.assign(mockFlags, { issuePages: true, issuesEverywhere: true })
    render(<Panel />)
    expect(asked().hierarchicalMenuProps).toBeUndefined()
    expect(asked().refinementProps.map(p => p.attribute)).toEqual(others)
  })

  it("still reads a topic chosen in the address where it is left out, and draws nothing", () => {
    Object.assign(mockFlags, { issuePages: true, issuesEverywhere: true })
    const { container } = render(<TopicsFromAddress />)
    expect(mockTopicsFilter).toHaveBeenCalledWith(topics)
    expect(container).toBeEmptyDOMElement()
  })
})
