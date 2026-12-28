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
    t: (key: string, opts?: { ns?: string }) =>
      key
        .split(".")
        .reduce(
          (o: any, part) => o?.[part],
          opts?.ns === "issues" ? issues : hearing
        ) ?? key
  })
}))

const housing = ISSUES.find(issue => issue.key === "housing")!

const heard = {
  billsInAgenda: [{ BillNumber: "S980" }],
  committeeCode: housing.committees[0],
  generalCourtNumber: "194",
  hearingId: "5197"
}

const links = () =>
  screen
    .getAllByRole("link")
    .map(link => [link.textContent, link.getAttribute("href")])

describe("the hearing page's way to its issue", () => {
  it("names the issue and leads to the hearing's own page under it", () => {
    mockFlags.issuePages = true
    const { container } = render(<HearingIssueLink hearing={heard} />)
    expect(container).toHaveTextContent("Part of the issue: Housing")
    expect(links()).toEqual([
      ["Housing", "/issues/194/housing"],
      [
        "See this hearing's bills, where they stand and what people said",
        "/issues/194/housing/5197"
      ]
    ])
  })

  it("leads to the issue alone for a hearing with no bills", () => {
    mockFlags.issuePages = true
    render(<HearingIssueLink hearing={{ ...heard, billsInAgenda: null }} />)
    expect(links()).toEqual([["Housing", "/issues/194/housing"]])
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
