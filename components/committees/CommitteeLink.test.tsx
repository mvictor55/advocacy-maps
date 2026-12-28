import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import { CommitteeLink } from "../links"

let mockFlags = { committeePages: true }
jest.mock("../featureFlags", () => ({ useFlags: () => mockFlags }))

const href = (court: number, code: string, known?: boolean) => {
  const { unmount } = render(
    <CommitteeLink court={court} code={code} known={known}>
      Ponds
    </CommitteeLink>
  )
  const to = screen.getByRole("link", { name: "Ponds" }).getAttribute("href")
  unmount()
  return to
}
const official = (code: string) =>
  `https://malegislature.gov/Committees/Detail/${code}`

describe("a committee's name", () => {
  it("opens MAPLE's page for it while those are on", () => {
    mockFlags = { committeePages: true }
    expect(href(194, "H34")).toBe("/committees/194/H34")
  })

  it("opens the Legislature's for one with no page here", () => {
    mockFlags = { committeePages: true }
    // Temporary, replaced, an earlier session's, or known to have no bills.
    expect(href(194, "TS30")).toBe(official("TS30"))
    expect(href(194, "J38")).toBe(official("J38"))
    expect(href(193, "J28")).toBe(official("J28"))
    expect(href(194, "J39", false)).toBe(official("J39"))
    // A hearing with no session on record.
    expect(href(NaN, "J28")).toBe(official("J28"))
  })

  it("opens the Legislature's, as before, while they are off", () => {
    mockFlags = { committeePages: false }
    expect(href(194, "H34")).toBe(official("H34"))
  })
})
