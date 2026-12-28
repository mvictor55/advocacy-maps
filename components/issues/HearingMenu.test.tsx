import "@testing-library/jest-dom"
import { render, screen, within } from "@testing-library/react"
import type { CatalogHearing } from "./catalog"
import { byBillCount, HearingMenu } from "./HearingMenu"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key,
    i18n: { language: "en" }
  })
}))

// What the address asks for: a flag is turned on by naming it there.
const mockQuery: Record<string, string> = {}
jest.mock("next/router", () => ({ useRouter: () => ({ query: mockQuery }) }))
afterEach(() => {
  delete mockQuery.plainHearingMenuLabel
})

// The session runs until January 5, 2027.
const clock = jest.spyOn(Date, "now")
beforeEach(() => clock.mockReturnValue(Date.parse("2026-10-01T12:00:00-04:00")))
afterAll(() => clock.mockRestore())

// Noon in Boston on a day of May 2025.
const day = (n: number) => Date.UTC(2025, 4, n, 16)

const hearing = (
  id: number,
  label: string,
  billCount: number,
  startsAt: number
): CatalogHearing => ({
  id,
  startsAt,
  committee: "Joint Committee on Financial Services",
  committeeCode: "J11",
  label,
  billCount
})

// Three hearings of the 2025-2026 session the standing list of sub-issues
// has plain names for (functions/src/shared/subIssues.ts), and three it has
// not, the earliest first, as an issue's page is given them.
const hearings = [
  hearing(5131, "Constitutional Amendment", 1, day(1)),
  hearing(5372, "Bill No", 26, day(2)),
  hearing(5297, "Municipal finance", 36, day(3)),
  hearing(5291, "Land Use, Zoning & Permitting", 22, day(4)),
  hearing(5485, "Late Files", 14, day(5)),
  hearing(5526, "Late File Legislation", 1, day(6))
]

const show = () =>
  render(<HearingMenu court={194} issueKey="insurance" hearings={hearings} />)
const lists = () =>
  within(screen.getByRole("navigation", { name: "menu.label" }))
    .getAllByRole("list")
    .map(list =>
      within(list)
        .getAllByRole("link")
        .map(link => link.textContent)
    )

describe("byBillCount", () => {
  it("puts the hearing with the most bills first, the earlier first among equals", () => {
    expect(byBillCount(hearings).map(h => h.id)).toEqual([
      5297, 5372, 5291, 5485, 5131, 5526
    ])
    // The list it was given is left as it was.
    expect(hearings[0].id).toBe(5131)
  })
})

describe("HearingMenu", () => {
  it("lists the hearings by number of bills, not by date", () => {
    show()
    const [, named, rest] = lists()
    expect(named.map(text => text?.match(/"count":(\d+)/)?.[1])).toEqual([
      "36",
      "26",
      "22",
      "1"
    ])
    expect(rest.map(text => text?.match(/"count":(\d+)/)?.[1])).toEqual([
      "14",
      "1"
    ])
  })

  it("names a hearing by its plain name first, and the committee's title second", () => {
    show()
    const [, named] = lists()
    expect(named[0]).toBe(
      'Land use, zoning and permittingMunicipal financeMay 3, 2025 · bill_count {"count":36}'
    )
    // No title of the committee's to add, or one that says the same.
    expect(named[1]).toBe('Home insuranceMay 2, 2025 · bill_count {"count":26}')
    expect(named[2]).toBe(
      'Land use, zoning and permittingMay 4, 2025 · bill_count {"count":22}'
    )
    // The list has no plain name for it: the committee's title is its name.
    expect(named[3]).toBe(
      'Constitutional AmendmentMay 1, 2025 · bill_count {"count":1}'
    )
  })

  it("keeps a hearing with a plain name out of the fold of hearings with no subject", () => {
    show()
    // "Bill No" names no subject, and "Home insurance" does.
    expect(screen.getByText('menu.rest {"count":2}')).toBeInTheDocument()
    const [, , rest] = lists()
    expect(rest.join(" ")).not.toContain("Home insurance")
  })

  it("calls its button on a phone by the plainer label only where that is turned on", () => {
    const { unmount } = show()
    expect(
      screen.getByRole("button", { name: 'menu.toggle {"count":6}' })
    ).toBeInTheDocument()
    unmount()
    mockQuery.plainHearingMenuLabel = "enabled"
    show()
    expect(
      screen.getByRole("button", { name: 'menu.toggle_plain {"count":6}' })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: 'menu.toggle {"count":6}' })
    ).not.toBeInTheDocument()
  })
})
