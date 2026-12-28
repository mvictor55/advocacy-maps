import "@testing-library/jest-dom"
import { act, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { UiState } from "instantsearch.js"
import homepage from "../../../public/locales/en/homepage.json"
import issues from "../../../public/locales/en/issues.json"
import search from "../../../public/locales/en/search.json"
import { BillSearch } from "./BillSearch"

/** The bill search whole, over a search index of a few invented bills: what
 * the filters show, what the index is asked, and what the address holds. */

const mockFlags = { issueFilter: true, livePagePolish: true }
jest.mock("components/featureFlags", () => ({
  useFlags: () => mockFlags,
  flags: () => mockFlags
}))

// The filters are in their column, as on a wide screen.
let mockInline = true
jest.mock("../useFiltersInline", () => ({ useFiltersInline: () => mockInline }))

const mockWords = { search, issues, homepage } as Record<string, unknown>
jest.mock("next-i18next", () => {
  /** The wording as the page has it, with its {{blanks}} filled. */
  const t = (key: string, opts: Record<string, unknown> = {}) => {
    const words = key
      .split(".")
      .reduce<any>(
        (at, part) => at?.[part],
        mockWords[String(opts.ns ?? "search")]
      )
    return typeof words === "string"
      ? words.replace(/{{(\w+)}}/g, (_, name) => String(opts[name]))
      : key
  }
  const i18n = { language: "en" }
  return {
    useTranslation: () => ({ t, i18n }),
    withTranslation: () => (Drawn: any) =>
      function Translated(props: any) {
        return <Drawn {...props} t={t} />
      }
  }
})

/** The page's address: what a shared link holds, and what is written back.
 * One for each visit, as a search left behind clears its own when it goes. */
let mockAddress: { state: UiState } = { state: {} }
jest.mock("react-instantsearch-router-nextjs", () => ({
  createInstantSearchRouterNext: () => {
    const address = mockAddress
    return {
      read: () => address.state,
      write: (state: UiState) => (address.state = state),
      createURL: () => "",
      onUpdate: () => undefined,
      dispose: () => undefined
    }
  }
}))

// Each test draws the whole search several times over.
jest.setTimeout(20000)

// The panel the filters open in on a phone asks how wide the screen is.
beforeAll(() => {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined
    } as unknown as MediaQueryList)
})

type Doc = Record<string, any>
const mockBills: Doc[] = [
  ["H1", 194, ["housing", "housing/housing", "housing/housing/9001"]],
  ["H2", 194, ["housing", "housing/housing", "housing/housing/9002"]],
  ["H3", 194, ["housing", "housing/housing"]],
  ["H4", 194, ["work", "work/taxes", "work/taxes/9003"]],
  ["H5", 194, ["none"]],
  ["H6", 193, undefined],
  ["H7", 193, undefined]
].map(([number, court, issues]) => ({
  number,
  court: String(court),
  title: `An Act about ${number}`,
  cosponsors: [],
  ...(issues ? { issues } : {}),
  "topics.lvl0": ["Taxation"],
  "topics.lvl1": [
    number === "H6" ? "Taxation > Property tax" : "Taxation > Sales tax"
  ]
}))

/** Whether the index was built with the places of its bills. */
let mockHasField = true
/** The fields each search named, to filter by or to count. */
const mockAsked: string[][] = []

// The search page's client: answers as an index with those bills would.
jest.mock("typesense-instantsearch-adapter", () => ({
  __esModule: true,
  default: class {
    searchClient = {
      search: async (requests: any[]) => ({
        results: requests.map(({ indexName, params }) => {
          const facets: string[] = [params.facets ?? []].flat()
          const filters: string[][] = (params.facetFilters ?? []).map(
            (f: string | string[]) => [f].flat()
          )
          mockAsked.push([
            ...facets,
            ...filters.flat().map(f => f.slice(0, f.indexOf(":")))
          ])
          const hits = mockBills.filter(bill =>
            filters.every(any =>
              any.some(f => {
                const [field, value] = [
                  f.slice(0, f.indexOf(":")),
                  f.slice(f.indexOf(":") + 1)
                ]
                return [bill[field] ?? []].flat().includes(value)
              })
            )
          )
          const counts: Record<string, Record<string, number>> = {}
          for (const facet of facets)
            for (const bill of hits)
              for (const value of [bill[facet] ?? []].flat()) {
                counts[facet] ??= {}
                counts[facet][value] = (counts[facet][value] ?? 0) + 1
              }
          return {
            index: indexName,
            hits: hits.map(h => ({ ...h, objectID: h.number })),
            nbHits: hits.length,
            page: 0,
            nbPages: 1,
            hitsPerPage: 20,
            processingTimeMS: 1,
            query: params.query || "*",
            params: "",
            facets: counts
          }
        })
      })
    }
  }
}))

jest.mock("./BillHit", () => ({
  BillHit: ({ hit }: { hit: Doc }) => <p>{hit.title}</p>
}))

// What the filter asks beside the search: the sessions placed, the hearings.
const mockQuery = jest.fn(async ([{ collection }]: any[]) => {
  if (collection === "hearings")
    return [
      {
        found: 3,
        hits: [
          [9001, "J28", "Roofs"],
          [9002, "J28", "Roofs"],
          [9003, "J26", "Late fees"]
        ].map(([eventId, committeeCode, topic]) => ({
          document: {
            eventId,
            committeeCode,
            agendaTopics: [topic],
            startsAt: Date.UTC(2025, 5, Number(eventId) - 9000, 14)
          }
        }))
      }
    ]
  if (!mockHasField) throw new Error("no field named `issues`")
  const placed = mockBills.filter(b => b.issues)
  return [
    {
      found: placed.length,
      facet_counts: [
        {
          field_name: "court",
          counts: [...new Set(placed.map(b => b.court))].map(value => ({
            value,
            count: 1
          }))
        }
      ]
    }
  ]
})
jest.mock("../../getStarted/hearings", () => ({
  ...jest.requireActual("../../getStarted/hearings"),
  query: (searches: any[]) => mockQuery(searches)
}))

const found = () =>
  screen.queryAllByText(/^An Act about/).map(e => e.textContent!.slice(13))
const tags = () =>
  [...document.querySelectorAll(".ais-CurrentRefinements-item")]
    .map(e => e.textContent!.replace(/✕/g, "").trim())
    .sort()
const box = (name: string | RegExp) => screen.getByRole("checkbox", { name })
const open = (name: string) =>
  userEvent.click(screen.getByRole("button", { name: `What is under ${name}` }))
const heading = (name: string) =>
  screen.queryByText(name, { selector: "p", exact: true })
const chosen = () => mockAddress.state.bills?.refinementList?.issues

const visit = async (
  refinementList: Record<string, string[]> = { court: ["194"] },
  rest: object = {}
) => {
  mockAddress = { state: { bills: { refinementList, ...rest } } as UiState }
  const page = render(<BillSearch />)
  await waitFor(() => expect(found().length).toBeGreaterThan(0))
  await act(async () => undefined)
  return page
}

beforeEach(() => {
  mockFlags.issueFilter = true
  mockHasField = true
  mockInline = true
  mockAsked.length = 0
  mockQuery.mockClear()
})

describe("the bill search with the filter by issue on", () => {
  it("filters by a topic, by an issue and by a part of it", async () => {
    await visit()
    expect(heading("Issues")).toBeInTheDocument()
    expect(heading("Topics")).not.toBeInTheDocument()

    await userEvent.click(box(/^Housing, Transit & Community/))
    await waitFor(() => expect(found()).toEqual(["H1", "H2", "H3"]))
    expect(tags()).toContain("Topic: Housing, Transit & Community")

    await open("Housing, Transit & Community")
    await userEvent.click(box(/^Housing 3/))
    await waitFor(() => expect(tags()).toContain("Issue: Housing"))
    expect(chosen()).toEqual(["housing/housing"])

    await open("Housing")
    // Two hearings with the one name are told apart by their days.
    expect(box(/^Roofs \(Jun 2, 2025\)/)).toBeInTheDocument()
    await userEvent.click(box(/^Roofs \(Jun 1, 2025\)/))
    await waitFor(() => expect(found()).toEqual(["H1"]))
    expect(tags()).toContain("Part: Roofs (Jun 1, 2025)")
    expect(chosen()).toEqual(["housing/housing/9001"])
    // What is over it shows that something in it is chosen.
    expect(box(/^Housing 3/)).toBePartiallyChecked()
    expect(box(/^Housing 3/)).not.toBeChecked()
  })

  it("has the bills in no issue as a choice of their own", async () => {
    await visit()
    await userEvent.click(box(/^No issue yet/))
    await waitFor(() => expect(found()).toEqual(["H5"]))
    expect(tags()).toEqual(["No issue yet", "Session: 2025–2026"])
  })

  it("reads a shared link, with the filters shut away as on a phone", async () => {
    mockInline = false
    await visit({
      court: ["194"],
      issues: ["housing/housing/9002", "work/taxes"]
    })
    expect(found()).toEqual(["H2", "H4"])
    await waitFor(() =>
      expect(tags()).toEqual([
        "Issue: Taxes",
        "Part: Roofs (Jun 2, 2025)",
        "Session: 2025–2026"
      ])
    )
    await userEvent.click(screen.getByRole("button", { name: "Remove Taxes" }))
    await waitFor(() => expect(found()).toEqual(["H2"]))
  })

  it("has Topics for a session not placed, and drops an issue that can't match", async () => {
    await visit({ court: ["193"], issues: ["housing"] })
    await waitFor(() => expect(found()).toEqual(["H6", "H7"]))
    expect(heading("Issues")).not.toBeInTheDocument()
    expect(heading("Topics")).toBeInTheDocument()
    expect(tags()).toEqual(["Session: 2023–2024"])
    expect(chosen()).toBeUndefined()
  })

  it("has both, saying what each covers, where some sessions are placed", async () => {
    for (const court of [["193", "194"], []]) {
      const { unmount } = await visit({ court })
      expect(found()).toHaveLength(7)
      expect(heading("Issues")).toBeInTheDocument()
      expect(heading("Topics")).toBeInTheDocument()
      expect(
        screen.getByText(/^For bills of 2025–2026\. For other sessions/)
      ).toBeInTheDocument()
      expect(screen.getByText("For bills of any session.")).toBeInTheDocument()
      unmount()
    }
  })

  it("covers an earlier session from the day its bills are placed", async () => {
    const earlier = mockBills.filter(b => b.court === "193")
    earlier.forEach(b => (b.issues = ["work", "work/taxes"]))
    try {
      await visit({ court: ["193"] })
      expect(heading("Issues")).toBeInTheDocument()
      expect(heading("Topics")).not.toBeInTheDocument()
    } finally {
      earlier.forEach(b => delete b.issues)
    }
  })

  it("still follows an older link with a topic in it", async () => {
    await visit(
      { court: ["193", "194"] },
      {
        multiselectHierarchicalMenu: {
          "topics.lvl1": ["Taxation > Property tax"]
        }
      }
    )
    expect(found()).toEqual(["H6"])
    expect(tags()).toContain("Topic: Property tax")
  })

  it("stays as it was while the index has no places, and does not ask for them", async () => {
    mockHasField = false
    await visit({ court: ["194"], issues: ["housing"] })
    expect(heading("Issues")).not.toBeInTheDocument()
    expect(heading("Topics")).toBeInTheDocument()
    expect(found()).toHaveLength(5)
    expect(mockAsked.flat()).not.toContain("issues")
  })
})

describe("the bill search with the filter by issue off", () => {
  beforeEach(() => {
    mockFlags.issueFilter = false
  })

  it("has the Topics filter, and never names the new field to the index", async () => {
    await visit({ court: ["194"], issues: ["housing"] })
    expect(heading("Topics")).toBeInTheDocument()
    expect(heading("Issues")).not.toBeInTheDocument()
    expect(found()).toHaveLength(5)
    expect(mockAsked.flat()).toContain("topics.lvl1")
    expect(mockAsked.flat()).not.toContain("issues")
    expect(mockQuery).not.toHaveBeenCalled()
  })

  it("filters by topic as before", async () => {
    await visit({ court: ["193"] })
    const topics = heading("Topics")!.parentElement!
    await userEvent.click(within(topics).getByRole("button"))
    await userEvent.click(
      within(topics).getByRole("checkbox", { name: /Prop/ })
    )
    await waitFor(() => expect(found()).toEqual(["H6"]))
    expect(tags()).toContain("Topic: Property tax")
  })
})
