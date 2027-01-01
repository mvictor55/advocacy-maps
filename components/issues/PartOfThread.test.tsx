import "@testing-library/jest-dom"
import { act, render, screen } from "@testing-library/react"
import { Bill } from "../db/bills"
import { ISSUES } from "../getStarted/issues"
import { PartOfThread, useThreadRead } from "./PartOfThread"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))

// The hearings' records and the bills, by path and id; cleared for each test.
const mockDocs: Record<string, unknown> = {}
const mockBills: Record<string, unknown> = {}
const mockGetDoc = jest.fn(async ({ path }: { path: string }) => ({
  exists: () => path in mockDocs,
  data: () => mockDocs[path]
}))
jest.mock("firebase/firestore", () => ({
  doc: (_db: unknown, collection: string, id: string) => ({
    path: `${collection}/${id}`
  }),
  getDoc: (ref: { path: string }) => mockGetDoc(ref)
}))
jest.mock("../firebase", () => ({ firestore: {} }))
// The hearings search: the hearings a search for a bill's number finds.
const mockSearch = jest.fn(async (_searches: { filter_by: string }[]) => [
  { found: 0, hits: [] as { document: unknown }[] }
])
jest.mock("../getStarted/hearings", () => ({
  ...jest.requireActual("../getStarted/hearings"),
  query: (searches: { filter_by: string }[]) => mockSearch(searches)
}))
// The bills a proposal's versions are read from.
const mockVersions = new Map<string, unknown>()
jest.mock("./histories", () => ({
  readWithLater: async () => mockVersions
}))
jest.mock("../db/bills", () => ({
  getBill: async (_court: number, id: string) => mockBills[id]
}))

// An issue that goes by its hearings and one of its committees, as the
// catalog has them.
const issue = ISSUES.find(i => i.key === "transportation")!
const committee = issue.committees[0]

const hearing = (session: number) => ({
  content: {
    HearingHost: { CommitteeCode: committee, GeneralCourtNumber: session }
  }
})

const bill = (id: string, rest: Partial<Bill> = {}) =>
  ({
    id,
    court: 194,
    content: { Title: `An Act on ${id}`, LegislationTypeName: "Bill" },
    history: [],
    currentCommittee: { id: committee, name: "A committee" },
    ...rest
  } as Bill)

async function renderTrail(of: Bill) {
  render(<PartOfThread bill={of} />)
  // The thread is read after the page has loaded.
  await act(async () => {})
}

const proposalLink = () =>
  screen.queryByRole("link", { name: "bill.thread.link" })

describe("PartOfThread", () => {
  beforeEach(() => {
    for (const key of Object.keys(mockDocs)) delete mockDocs[key]
    for (const key of Object.keys(mockBills)) delete mockBills[key]
    mockVersions.clear()
    mockGetDoc.mockClear()
    mockSearch.mockClear()
  })

  it("links a heard bill to its issue and to the proposal's page", async () => {
    mockDocs["events/hearing-5114"] = hearing(194)
    await renderTrail(bill("H9078", { hearingIds: ["hearing-5114"] }))
    expect(
      screen.getByRole("link", { name: `catalog.issues.${issue.key}` })
    ).toHaveAttribute("href", `/issues/194/${issue.key}`)
    expect(proposalLink()).toHaveAttribute(
      "href",
      "/issues/194/proposals/H9078"
    )
  })

  it("links to no proposal from an order, which is of none", async () => {
    const content = { Title: "Study order", LegislationTypeName: "Order" }
    await renderTrail(bill("H9078", { content } as Partial<Bill>))
    expect(
      screen.getByRole("link", { name: `catalog.issues.${issue.key}` })
    ).toBeInTheDocument()
    expect(proposalLink()).not.toBeInTheDocument()
  })

  it("tells a page when the reading is over, with a thread or without", async () => {
    const seen: string[] = []
    const Probe = ({ of, enabled }: { of: Bill; enabled: boolean }) => {
      const { thread, read } = useThreadRead(of, enabled)
      seen.push(`${read ? "read" : "reading"}:${thread?.heard ?? "none"}`)
      return null
    }
    mockDocs["events/hearing-5114"] = hearing(194)
    const heardBill = bill("H9078", { hearingIds: ["hearing-5114"] })
    const first = render(<Probe of={heardBill} enabled />)
    expect(seen).toEqual(["reading:none"])
    await act(async () => {})
    expect(seen[seen.length - 1]).toBe("read:H9078")
    first.unmount()

    // A bill with no thread: read, and none.
    seen.length = 0
    const second = render(<Probe of={bill("H1")} enabled />)
    await act(async () => {})
    expect(seen[seen.length - 1]).toBe("read:none")
    second.unmount()

    // Switched off, nothing is read.
    seen.length = 0
    mockGetDoc.mockClear()
    render(<Probe of={heardBill} enabled={false} />)
    await act(async () => {})
    expect(seen[seen.length - 1]).toBe("reading:none")
    expect(mockGetDoc).not.toHaveBeenCalled()
  })

  it("shows the thread the page has already read, and reads nothing", async () => {
    render(
      <PartOfThread
        bill={bill("H9746", { hearingIds: ["hearing-9"] })}
        thread={{
          issueKey: issue.key,
          eventId: 5114,
          heard: "H9078",
          record: issue.key
        }}
      />
    )
    await act(async () => {})
    // By the bill's own number, which leads to the proposal it is of.
    expect(proposalLink()).toHaveAttribute(
      "href",
      "/issues/194/proposals/H9746"
    )
    expect(mockGetDoc).not.toHaveBeenCalled()
  })

  it("names each sub-issue of a sorted bill, and its committee's issue once", async () => {
    // H1573 is under "Other housing bills", and H5000 under zoning
    // (functions/src/shared/sortedBills/194/housing.txt).
    const { rerender } = render(
      <PartOfThread
        bill={bill("H5000")}
        thread={{
          issueKey: "housing",
          eventId: 5598,
          heard: "H5000",
          record: null
        }}
      />
    )
    expect(
      await screen.findByRole("link", {
        name: "Zoning and building more homes"
      })
    ).toHaveAttribute("href", "/issues/194/housing/5367")
    // One entry for the issue, and who put it there said once.
    expect(
      screen.getAllByRole("link", { name: "catalog.issues.housing" })
    ).toHaveLength(1)
    expect(
      screen.getByText(/bill\.thread\.committee_and_sub_issues/)
    ).toHaveTextContent(
      "catalog.issues.housing › Zoning and building more homes"
    )
    expect(proposalLink()).toHaveAttribute(
      "href",
      "/issues/194/proposals/H5000"
    )
    const other = bill("H1573", {
      currentCommittee: { id: "J28", name: "Housing" }
    })
    rerender(<PartOfThread bill={other} thread={null} />)
    expect(
      await screen.findByRole("link", { name: "sub_issue.other.name" })
    ).toHaveAttribute("href", "/issues/194/housing/other")
  })

  it("has the sub-issues of the bills a new draft replaced", async () => {
    const version = (id: string, actions: string[]) =>
      mockVersions.set(id, { id, title: `An Act on ${id}`, actions })
    version("H5000", ["Accompanied a new draft, see H9990"])
    version("S2701", ["Accompanied a new draft, see H9990"])
    version("H9990", ["New draft of H5000 and S2701"])
    render(<PartOfThread bill={bill("H9990")} thread={null} />)
    await act(async () => {})
    expect(
      screen
        .getAllByRole("link")
        .map(a => a.getAttribute("href"))
        .filter(href => /\d\/[a-z-]+\/\d+$/.test(href!))
    ).toEqual([
      "/issues/194/housing/5367",
      expect.stringMatching(/older-adults/)
    ])
    // Three issues, and who put it there is said once for all of them.
    expect(screen.getAllByText(/bill\.thread\.[a-z_]*sub_issues/)).toHaveLength(
      1
    )
  })

  it("given that the page has found no thread, shows the issue alone", async () => {
    mockDocs["events/hearing-5114"] = hearing(194)
    render(
      <PartOfThread
        bill={bill("H9078", { hearingIds: ["hearing-5114"] })}
        thread={null}
      />
    )
    await act(async () => {})
    expect(
      screen.getByRole("link", { name: `catalog.issues.${issue.key}` })
    ).toBeInTheDocument()
    expect(mockGetDoc).not.toHaveBeenCalled()
  })

  /** The thread read for a bill, as its page reads it. */
  const readFor = async (of: Bill) => {
    const seen: (string | null)[] = []
    const Probe = () => {
      const { thread, read } = useThreadRead(of, true)
      if (read) seen.push(thread && `${thread.heard}:${thread.eventId}`)
      return null
    }
    render(<Probe />)
    await act(async () => {})
    return seen[seen.length - 1]
  }

  it("takes no hearing from another session", async () => {
    // The bill's record names the hearing of an earlier session's bill of
    // the same number.
    mockDocs["events/hearing-4626"] = hearing(193)
    expect(await readFor(bill("H9078", { hearingIds: ["hearing-4626"] }))).toBe(
      null
    )
    // The hearings search was asked, and has no hearing of the session.
    expect(mockSearch).toHaveBeenCalledTimes(1)
  })

  it("finds in the hearings search the hearing a bill's record misnames", async () => {
    mockDocs["events/hearing-4626"] = hearing(193)
    mockSearch.mockResolvedValueOnce([
      {
        found: 1,
        hits: [{ document: { eventId: 5114, committeeCode: committee } }]
      }
    ])
    expect(await readFor(bill("H9078", { hearingIds: ["hearing-4626"] }))).toBe(
      "H9078:5114"
    )
    // Asked for this bill, in its own session.
    expect(mockSearch).toHaveBeenCalledTimes(1)
    expect(mockSearch.mock.calls[0][0][0].filter_by).toBe(
      "court:=194 && billNumbers:=H9078"
    )
  })

  it("shows the committee's issue where the hearings search can't be reached", async () => {
    mockDocs["events/hearing-4626"] = hearing(193)
    mockSearch.mockRejectedValueOnce(new Error("search is down"))
    await renderTrail(bill("H9078", { hearingIds: ["hearing-4626"] }))
    expect(
      screen.getByRole("link", { name: `catalog.issues.${issue.key}` })
    ).toBeInTheDocument()
  })

  it("follows a later number to the bill heard in its own session", async () => {
    mockDocs["events/hearing-4626"] = hearing(193)
    mockDocs["events/hearing-5114"] = hearing(194)
    mockBills.H9078 = bill("H9078", { hearingIds: ["hearing-4626"] })
    mockBills.H9080 = bill("H9080", { hearingIds: ["hearing-5114"] })
    expect(
      await readFor(
        bill("H9746", {
          history: [
            {
              Date: "",
              Branch: "House",
              Action: "New draft of H9078 and H9080"
            }
          ]
        })
      )
    ).toBe("H9080:5114")
  })
})
