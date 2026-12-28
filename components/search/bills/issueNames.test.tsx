import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import { OTHER_PART } from "functions/src/shared"
import { useIssueNames } from "./IssueFilterContext"

jest.mock("next-i18next", () => {
  const t = (key: string, opts?: Record<string, unknown>) =>
    opts?.issue ? `${key}(${opts.issue})` : key
  return { useTranslation: () => ({ t, i18n: { language: "en" } }) }
})
jest.mock("components/featureFlags", () => ({ useFlags: () => ({}) }))

const Name = ({ part }: { part: number }) => {
  const nameOf = useIssueNames()
  return <p>{nameOf({ topic: "housing", issue: "housing", part })}</p>
}

describe("the search filter's names for the parts of an issue", () => {
  it("are the sub-issue's own, and Other's", () => {
    render(
      <>
        <Name part={5474} />
        <Name part={OTHER_PART} />
      </>
    )
    expect(screen.getByText("Rent, landlords and tenants")).toBeInTheDocument()
    expect(screen.getByText(/^sub_issue\.other\.name/)).toBeInTheDocument()
  })
})
