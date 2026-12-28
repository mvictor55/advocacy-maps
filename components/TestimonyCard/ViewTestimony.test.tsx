import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import ViewTestimony from "./ViewTestimony"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) =>
      ((
        {
          "viewTestimony.allTestimonies": "All Testimonies",
          "ballotQuestion.viewTestimony.allPerspectives": "All Perspectives",
          "ballotQuestion.viewTestimony.browsePerspectives":
            "Browse Perspectives",
          "ballotQuestion.viewTestimony.noPerspectives":
            "There are no perspectives"
        } as Record<string, string>
      )[key] ?? key)
  })
}))

jest.mock("../auth", () => ({
  useAuth: () => ({ user: null })
}))

// The list is under test here, not the card.
jest.mock("./TestimonyItem", () => ({
  TestimonyItem: ({ testimony }: { testimony: { id: string } }) => (
    <div data-testid="item">{testimony.id}</div>
  )
}))

const emptyListing = {
  items: { result: [] },
  setFilter: jest.fn(),
  pagination: {
    currentPage: 1,
    itemsPerPage: 10,
    hasPreviousPage: false,
    hasNextPage: false
  }
} as any

// Stands in for a Firestore timestamp, which the list compares with < and >.
const at = (seconds: number) => ({ valueOf: () => seconds })
const listingOf = (result: unknown[]) => ({
  ...emptyListing,
  items: { result }
})
const listed = () => screen.queryAllByTestId("item").map(el => el.textContent)

describe("ViewTestimony and cosigns", () => {
  const items = [
    { id: "own-words", content: "My own words.", publishedAt: at(3) },
    {
      id: "cosign-with-note",
      content: "I agree.",
      cosignOfId: "own-words",
      publishedAt: at(2)
    },
    {
      id: "cosign-no-note",
      content: "",
      cosignOfId: "own-words",
      publishedAt: at(1)
    }
  ]

  it("leaves cosigns with no note out of a bill's list", () => {
    render(<ViewTestimony {...listingOf(items)} />)
    expect(listed()).toEqual(["own-words", "cosign-with-note"])
  })

  it("shows every cosign on its author's profile", () => {
    render(<ViewTestimony {...listingOf(items)} onProfilePage />)
    expect(listed()).toEqual([
      "own-words",
      "cosign-with-note",
      "cosign-no-note"
    ])
  })
})

describe("ViewTestimony", () => {
  it("keeps testimony copy for default testimony lists", () => {
    render(<ViewTestimony {...emptyListing} />)

    expect(screen.getByText("All Testimonies")).toBeInTheDocument()
    expect(screen.queryByText("All Perspectives")).not.toBeInTheDocument()
  })

  it("uses perspective copy for ballot-question testimony lists", () => {
    render(<ViewTestimony {...emptyListing} variant="ballotQuestion" />)

    expect(screen.getByText("All Perspectives")).toBeInTheDocument()
    expect(screen.getByText("Browse Perspectives")).toBeInTheDocument()
    expect(screen.getByText("There are no perspectives")).toBeInTheDocument()
  })
})
