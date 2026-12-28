import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import { CollapsibleRefinements } from "./CollapsibleRefinements"

const mockItems = [
  {
    indexName: "hearings",
    indexId: "hearings",
    attribute: "court",
    label: "Session",
    refinements: [
      {
        attribute: "court",
        type: "disjunctive",
        value: "194",
        label: "2025–2026"
      }
    ],
    refine: jest.fn()
  },
  {
    indexName: "hearings",
    indexId: "hearings",
    attribute: "hasVideo",
    label: "",
    refinements: [
      {
        attribute: "hasVideo",
        type: "disjunctive",
        value: "true",
        label: "Has video"
      }
    ],
    refine: jest.fn()
  }
]

jest.mock("react-instantsearch", () => ({
  useCurrentRefinements: () => ({ items: mockItems, canRefine: true })
}))

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key
  })
}))

describe("CollapsibleRefinements", () => {
  it("puts a filter's name before its tags, and none before a phrase", () => {
    render(<CollapsibleRefinements />)
    const [session, video] = screen.getAllByRole("listitem")
    expect(session).toHaveTextContent("Session: 2025–2026")
    expect(video).toHaveTextContent(/^Has video/)
    expect(video.querySelector(".ais-CurrentRefinements-label")).toBeNull()
    expect(
      screen.getByRole("button", {
        name: 'remove_tag {"label":"Has video"}'
      })
    ).toBeInTheDocument()
  })
})
