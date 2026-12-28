import "@testing-library/jest-dom"
import { fireEvent, render, screen, within } from "@testing-library/react"
import { MemberSearchIndex, MemberSearchIndexItem } from "components/db"
import { currentGeneralCourt } from "functions/src/shared"

import {
  LegislatorDirectory,
  listMembers,
  matchesQuery
} from "./LegislatorDirectory"

jest.mock("next/router", () => ({
  useRouter: () => ({ asPath: "/legislators", query: {} })
}))

const en: Record<string, string> = {
  legislators: "Legislators",
  "navigation.home": "Home",
  "party.democratic": "Democratic Party",
  "party.republican": "Republican Party",
  "directory.title": "Legislators",
  "directory.address.title": "Find yours by address",
  "directory.address.pages": "Their pages on MAPLE:",
  "directory.list.title": "Find a legislator by name",
  "directory.list.search": "Name or district",
  "directory.list.chamber": "House or Senate",
  "directory.list.all": "All ({{total}})",
  "directory.list.house": "House ({{total}})",
  "directory.list.senate": "Senate ({{total}})",
  "directory.list.representative": "Rep. {{name}}",
  "directory.list.senator": "Sen. {{name}}",
  "directory.list.count": "{{count}} legislators",
  "directory.list.none": "No legislator here matches what you typed.",
  "directory.list.loading": "Loading the list of legislators…",
  "directory.list.failed": "MAPLE could not load the list of legislators."
}
jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, values: Record<string, string | number> = {}) =>
      (en[key] ?? key).replace(/{{(\w+)}}/g, (_, name) => `${values[name]}`)
  })
}))

// Invented members, as the session's list has them: each chamber in order
// of first name. One has no district or party yet, which the stored list
// gives as null.
const item = <B extends "House" | "Senate">(
  Branch: B,
  MemberCode: string,
  Name: string,
  District: string | null,
  Party: string | null
) =>
  ({ Branch, MemberCode, Name, District, Party } as unknown as {
    Branch: B
  } & MemberSearchIndexItem)

const index: MemberSearchIndex = {
  representatives: [
    item("House", "IOR1", "Imani Okafor-Reyes", "3rd Berkshire", "Republican"),
    item("House", "RTE1", "Rowan T. Ellery, Jr.", "9th Hampden", "Democrat"),
    item("House", "TGO1", "Tomás Gómez", null, null)
  ],
  senators: [
    item("Senate", "MAB0", "Marisol A. Brandt", "Second Essex", "Unenrolled")
  ]
}

let mockSearch: { index?: MemberSearchIndex; loading: boolean }
jest.mock("components/db", () => ({ useMemberSearch: () => mockSearch }))

const mockFlags: { legislatorAddressLookup?: boolean } = {}
jest.mock("components/featureFlags", () => ({ useFlags: () => mockFlags }))

// The address lookup has its own tests. This stands in for it and finds one
// address: the representative above, and a Senate seat with no one in it.
jest.mock("components/getStarted/HomeLookup", () => ({
  __esModule: true,
  default: ({ onFound }: { onFound: (found: unknown) => void }) => (
    <button
      onClick={() =>
        onFound({
          address: "1 Example Way",
          municipality: "Exampleton",
          representative: {
            district: "9th Hampden",
            member: { id: "RTE1", district: "9th Hampden", name: "R. Ellery" }
          },
          senator: { district: "Second Essex", member: null }
        })
      }
    >
      {"Look up"}
    </button>
  )
}))

const names = (within_: HTMLElement) =>
  within(within_)
    .getAllByRole("link")
    .map(a => a.querySelector(".name")?.textContent)

beforeEach(() => {
  mockSearch = { index, loading: false }
  delete mockFlags.legislatorAddressLookup
})

describe("listMembers", () => {
  it("puts both chambers in one list, in order of last name", () => {
    expect(listMembers(index).map(m => m.name)).toEqual([
      "Marisol A. Brandt",
      "Rowan T. Ellery, Jr.",
      "Tomás Gómez",
      "Imani Okafor-Reyes"
    ])
  })
})

describe("matchesQuery", () => {
  const [, ellery, gomez] = listMembers(index)

  it("finds a legislator by any part of the name, in any order", () => {
    expect(matchesQuery(ellery, "ellery")).toBe(true)
    expect(matchesQuery(ellery, "Ellery Rowan")).toBe(true)
    expect(matchesQuery(ellery, "  row ")).toBe(true)
    expect(matchesQuery(ellery, "brandt")).toBe(false)
    expect(matchesQuery(ellery, "")).toBe(true)
  })

  it("finds a name with an accent typed without it", () => {
    expect(matchesQuery(gomez, "gomez")).toBe(true)
    expect(matchesQuery(gomez, "Gómez")).toBe(true)
  })

  it("finds a legislator by district, and ignores a title typed first", () => {
    expect(matchesQuery(ellery, "hampden")).toBe(true)
    expect(matchesQuery(ellery, "Rep. Ellery")).toBe(true)
    expect(matchesQuery(ellery, "senator ellery")).toBe(true)
    // A legislator without a district yet is still found by name.
    expect(matchesQuery(gomez, "tomas")).toBe(true)
    expect(matchesQuery(gomez, "hampden")).toBe(false)
  })
})

describe("LegislatorDirectory", () => {
  it("has one main heading and a breadcrumb back to the home page", () => {
    render(<LegislatorDirectory />)

    const headings = screen.getAllByRole("heading", { level: 1 })
    expect(headings).toHaveLength(1)
    expect(headings[0]).toHaveTextContent("Legislators")
    const trail = screen.getByRole("navigation")
    expect(within(trail).getByRole("link", { name: "Home" })).toHaveAttribute(
      "href",
      "/"
    )
  })

  it("lists every member, each linking to their page", () => {
    render(<LegislatorDirectory />)

    const list = screen.getByRole("region", {
      name: "Find a legislator by name"
    })
    expect(names(list)).toEqual([
      "Sen. Marisol A. Brandt",
      "Rep. Rowan T. Ellery, Jr.",
      "Rep. Tomás Gómez",
      "Rep. Imani Okafor-Reyes"
    ])
    expect(
      within(list).getByRole("link", { name: /Rowan T\. Ellery/ })
    ).toHaveAttribute("href", `/legislators/${currentGeneralCourt}/RTE1`)
    expect(
      within(list).getByRole("link", { name: /Marisol A\. Brandt/ })
    ).toHaveAttribute("href", `/legislators/${currentGeneralCourt}/MAB0`)
    expect(within(list).getByText("4 legislators")).toBeInTheDocument()
  })

  it("says each one's district and party, and leaves out what is missing", () => {
    render(<LegislatorDirectory />)

    expect(
      screen.getByRole("link", { name: /Rowan T\. Ellery/ })
    ).toHaveTextContent("9th Hampden · Democratic Party")
    expect(
      screen.getByRole("link", { name: /Imani Okafor-Reyes/ })
    ).toHaveTextContent("3rd Berkshire · Republican Party")
    expect(
      screen.getByRole("link", { name: /Marisol A\. Brandt/ })
    ).toHaveTextContent("Second Essex · Unenrolled")
    expect(screen.getByRole("link", { name: /Tomás Gómez/ }).textContent).toBe(
      "Rep. Tomás Gómez"
    )
  })

  it("narrows the list as a name is typed", () => {
    render(<LegislatorDirectory />)

    const list = screen.getByRole("region", {
      name: "Find a legislator by name"
    })
    const box = screen.getByLabelText("Name or district")
    fireEvent.change(box, { target: { value: "gomez" } })
    expect(names(list)).toEqual(["Rep. Tomás Gómez"])

    fireEvent.change(box, { target: { value: "nobody" } })
    expect(within(list).queryAllByRole("link")).toHaveLength(0)
    expect(
      within(list).getByText("No legislator here matches what you typed.")
    ).toBeInTheDocument()
  })

  it("narrows the list to the House or the Senate", () => {
    render(<LegislatorDirectory />)

    const list = screen.getByRole("region", {
      name: "Find a legislator by name"
    })
    expect(screen.getByRole("button", { name: "All (4)" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    fireEvent.click(screen.getByRole("button", { name: "Senate (1)" }))
    expect(names(list)).toEqual(["Sen. Marisol A. Brandt"])
    expect(screen.getByRole("button", { name: "Senate (1)" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )

    fireEvent.click(screen.getByRole("button", { name: "House (3)" }))
    expect(names(list)).toHaveLength(3)
  })

  it("says so while the list loads, and when it cannot be loaded", () => {
    mockSearch = { index: undefined, loading: true }
    const { unmount } = render(<LegislatorDirectory />)
    expect(
      screen.getByText("Loading the list of legislators…")
    ).toBeInTheDocument()
    unmount()

    mockSearch = { index: undefined, loading: false }
    render(<LegislatorDirectory />)
    expect(screen.getByRole("alert")).toHaveTextContent(
      "MAPLE could not load the list of legislators."
    )
    expect(screen.queryByLabelText("Name or district")).not.toBeInTheDocument()
  })

  it("leaves the address lookup out while that is off", () => {
    render(<LegislatorDirectory />)

    expect(screen.queryByText("Find yours by address")).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Look up" })
    ).not.toBeInTheDocument()
  })

  it("links to the pages of the legislators an address finds", () => {
    mockFlags.legislatorAddressLookup = true
    render(<LegislatorDirectory />)

    const lookup = screen.getByRole("region", { name: "Find yours by address" })
    expect(within(lookup).queryAllByRole("link")).toHaveLength(0)

    fireEvent.click(within(lookup).getByRole("button", { name: "Look up" }))
    // The empty Senate seat has no page to link to.
    expect(
      within(lookup).getByText("Their pages on MAPLE:")
    ).toBeInTheDocument()
    expect(names(lookup)).toEqual(["Rep. Rowan T. Ellery, Jr."])
    expect(within(lookup).getByRole("link")).toHaveAttribute(
      "href",
      `/legislators/${currentGeneralCourt}/RTE1`
    )
  })
})
