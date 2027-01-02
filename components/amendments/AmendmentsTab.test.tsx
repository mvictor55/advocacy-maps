import "@testing-library/jest-dom"
import { fireEvent, render, screen, within } from "@testing-library/react"
import i18next from "i18next"
import billPage from "public/locales/en/billPage.json"
import {
  AmendmentFacts,
  writeFacts
} from "../../functions/src/shared/amendments"
import { AmendmentsTab } from "./AmendmentsTab"
import { found, grouped } from "./groups"

// The real wording, so that what a reader sees is what is tested.
const mockI18n = i18next.createInstance()
mockI18n.init({
  lng: "en",
  resources: { en: { billPage } },
  interpolation: { escapeValue: false }
})
let mockQuery: Record<string, string> = {}
jest.mock("next/router", () => ({ useRouter: () => ({ query: mockQuery }) }))
afterEach(() => {
  mockQuery = {}
})
jest.mock("next-i18next", () => ({
  useTranslation: (ns: string) => ({
    t: mockI18n.getFixedT("en", ns),
    i18n: { language: "en" }
  })
}))

const facts = (
  number: string,
  outcome: AmendmentFacts["outcome"],
  rest: Partial<AmendmentFacts> = {}
): AmendmentFacts => ({
  number,
  title: `Title ${number}`,
  sponsor: "Cynthia Stone Creem",
  outcome,
  date: null,
  together: null,
  vote: null,
  redraft: null,
  under: [],
  printed: null,
  whole: false,
  inBill: null,
  ...rest
})

const answer = (rows: AmendmentFacts[], paragraphs?: string[]) => {
  global.fetch = jest.fn(async (url: string) =>
    url.startsWith("/api/amendments/list")
      ? { ok: true, json: async () => ({ lines: rows.map(writeFacts) }) }
      : { ok: !!paragraphs, status: 502, json: async () => ({ paragraphs }) }
  ) as unknown as typeof fetch
}
const open = (title: string) => {
  const details = screen.getByText(title).closest("details")!
  details.open = true
  fireEvent(details, new Event("toggle"))
  return details
}

describe("the groups of a list", () => {
  it("puts what was adopted first, then rejected, then withdrawn", async () => {
    answer([
      facts("1", "withdrawn"),
      facts("2", "rejected"),
      facts("3", "adopted")
    ])
    render(
      <AmendmentsTab
        court={194}
        page="S3228"
        amendments={{
          lists: [{ bill: "S3178", branch: "Senate", count: 3 }],
          links: []
        }}
      />
    )
    const headings = (await screen.findAllByRole("heading", { level: 3 })).map(
      ({ textContent }) => textContent
    )
    expect(headings).toEqual(["Adopted (1)", "Rejected (1)", "Withdrawn (1)"])
    expect(
      screen.getByText(/3 amendments were filed to S\.3178, another number/)
    ).toBeInTheDocument()
    // A short list needs no search.
    expect(screen.queryByRole("searchbox")).toBeNull()
  })

  it("puts a consolidated amendment before those in the bill, and the rest after", () => {
    const { adopted, consolidated } = grouped([
      facts("A", "adopted"),
      facts("9", "consolidated", { inBill: "none" }),
      facts("12", "consolidated", { inBill: "all" })
    ])
    expect(adopted.map(({ number }) => number)).toEqual(["A"])
    expect(consolidated.map(({ number }) => number)).toEqual(["12", "9"])
  })

  it("opens the one that the address names, and shows the rest when asked", async () => {
    mockQuery = { amendment: "2" }
    answer([facts("1", "adopted"), facts("2", "rejected")], ["Its text."])
    render(
      <AmendmentsTab
        court={194}
        page="S3178"
        amendments={{
          lists: [{ bill: "S3178", branch: "Senate", count: 2 }],
          links: []
        }}
      />
    )
    expect(await screen.findByText("Its text.")).toBeVisible()
    expect(screen.queryByText("Title 1")).toBeNull()
    fireEvent.click(
      screen.getByRole("button", { name: "See all 2 amendments" })
    )
    expect(screen.getByText("Title 1")).toBeInTheDocument()
  })

  it("searches a title, a sponsor's name and a number", () => {
    const one = facts("67", "rejected", { title: "Employment Protections" })
    for (const typed of ["creem", "employment creem", "67", "#67", ""])
      expect(found(one, typed)).toBe(true)
    expect(found(one, "employment tarr")).toBe(false)
  })
})

describe("an amendment", () => {
  const show = async (one: AmendmentFacts, paragraphs?: string[]) => {
    answer([one], paragraphs)
    render(
      <AmendmentsTab
        court={194}
        page="H1"
        amendments={{
          lists: [{ bill: "H1", branch: "House", count: 1 }],
          links: []
        }}
      />
    )
    await screen.findByText(one.title)
  }

  it("shows its vote and its full text once it is opened", async () => {
    await show(
      facts("67", "rejected", {
        date: "2026-07-23",
        together: 121,
        redraft: 1
      }),
      ["The text of it."]
    )
    expect(global.fetch).toHaveBeenCalledTimes(1)
    const details = open("Title 67")
    expect(
      within(details).getByText(
        "Rejected Jul 23, 2026, in one vote with 120 other amendments."
      )
    ).toBeInTheDocument()
    expect(
      within(details).getByText(/The Legislature shows only the latest version/)
    ).toBeInTheDocument()
    expect(await screen.findByText("The text of it.")).toBeInTheDocument()
    expect(
      within(details).getByRole("link", { name: /Legislature's website/ })
    ).toHaveAttribute(
      "href",
      "https://malegislature.gov/Bills/GetAmendmentContent/194/H1/67/House/Content"
    )
  })

  it("links to the Legislature's page where the text can't be loaded", async () => {
    await show(facts("5", "adopted"))
    open("Title 5")
    expect(
      await screen.findByText(/The text couldn't be loaded/)
    ).toBeInTheDocument()
  })

  it("never says that one listed under a consolidated amendment was not adopted", async () => {
    await show(facts("42", "consolidated", { under: ["D"] }))
    expect(
      screen.getByText("Listed under Consolidated Amendment D")
    ).toBeInTheDocument()
    expect(
      screen.getByText(/MAPLE hasn't compared these with the bill/)
    ).toBeInTheDocument()
    expect(screen.queryByText(/not adopted/i)).toBeNull()
  })
})
