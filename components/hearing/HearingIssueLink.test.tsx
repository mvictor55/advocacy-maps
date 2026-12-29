import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import hearing from "../../public/locales/en/hearing.json"
import issues from "../../public/locales/en/issues.json"
import { ISSUES } from "../getStarted/issues"
import { HearingIssueLink } from "./HearingIssueLink"

const mockFlags = { issuePages: true }
jest.mock("../featureFlags", () => ({ useFlags: () => mockFlags }))

// The page's real wording: hearing.json, or issues.json where asked for.
jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: { ns?: string; subject?: string }) =>
      (
        key
          .split(".")
          .reduce(
            (o: any, part) => o?.[part],
            opts?.ns === "issues" ? issues : hearing
          ) ?? key
      ).replace("{{subject}}", opts?.subject)
  })
}))

const insurance = ISSUES.find(issue => issue.key === "insurance")!

const heard = {
  committeeCode: insurance.committees[0],
  generalCourtNumber: "194",
  hearingId: "1"
}

const links = () =>
  screen
    .getAllByRole("link")
    .map(link => [link.textContent, link.getAttribute("href")])

describe("the hearing page's way to its issue", () => {
  it("names the issue its bills are sorted in, and leads there", () => {
    mockFlags.issuePages = true
    render(<HearingIssueLink hearing={{ ...heard, committeeCode: "J28" }} />)
    expect(links()).toEqual([["Housing", "/issues/194/housing"]])
    // The hearing is an event, not a part of the issue.
    expect(screen.getByText(/^Issue:/)).toBeInTheDocument()
  })

  it("shows nothing for a hearing no issue holds", () => {
    mockFlags.issuePages = true
    const { container } = render(
      <HearingIssueLink hearing={{ ...heard, committeeCode: "NO_SUCH" }} />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("shows nothing for a hearing of a session without issue pages", () => {
    mockFlags.issuePages = true
    const { container } = render(
      <HearingIssueLink hearing={{ ...heard, generalCourtNumber: "193" }} />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("shows nothing where the issue pages are off", () => {
    mockFlags.issuePages = false
    const { container } = render(<HearingIssueLink hearing={heard} />)
    expect(container).toBeEmptyDOMElement()
  })
})
