import "@testing-library/jest-dom"
import { render, screen, within } from "@testing-library/react"
import HeroSection from "./HeroSection"

const mockFlags = {
  issuePages: true,
  issuesEverywhere: true,
  conferences: true,
  lobbyingTable: true
}

jest.mock("components/featureFlags", () => ({
  flags: () => mockFlags,
  useFlags: () => mockFlags
}))

jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
  Trans: ({ i18nKey }: { i18nKey: string }) => <>{i18nKey}</>
}))

jest.mock("next/router", () => ({
  useRouter: () => ({ query: {}, pathname: "/" })
}))

describe("HeroSection", () => {
  beforeEach(() => {
    mockFlags.issuePages = true
    mockFlags.issuesEverywhere = true
  })

  it("leads the panel with the six topics, each opening its issues", () => {
    render(<HeroSection />)

    expect(screen.getByText("topicsByIssue")).toBeInTheDocument()
    const topics = screen
      .getAllByRole("link")
      .filter(a => a.getAttribute("href")?.startsWith("/issues#topic-"))
    expect(topics.map(a => a.getAttribute("href"))).toEqual([
      "/issues#topic-education",
      "/issues#topic-health",
      "/issues#topic-climate",
      "/issues#topic-democracy",
      "/issues#topic-housing",
      "/issues#topic-work"
    ])
    expect(within(topics[4]).getByText("topics.housing")).toBeInTheDocument()
    // The newer parts of the site keep their place, under the topics.
    expect(screen.getByText("newFeatures.title")).toBeInTheDocument()
  })

  it.each([
    { issuePages: true, issuesEverywhere: false },
    { issuePages: false, issuesEverywhere: true }
  ])("shows no topics with %o", on => {
    Object.assign(mockFlags, on)
    render(<HeroSection />)

    expect(screen.queryByText("topicsByIssue")).not.toBeInTheDocument()
    expect(screen.queryByText("topics.housing")).not.toBeInTheDocument()
    expect(screen.getByText("newFeatures.title")).toBeInTheDocument()
  })
})
