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
      `/issues/194/${issue.key}/5114/H9078`
    )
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
    const href = `/issues/194/${issue.key}/5114/H9078`
    render(
      <PartOfThread
        bill={bill("H9746", { hearingIds: ["hearing-9"] })}
        thread={{ href, issueKey: issue.key, eventId: 5114, heard: "H9078" }}
      />
    )
    await act(async () => {})
    expect(proposalLink()).toHaveAttribute("href", href)
    expect(mockGetDoc).not.toHaveBeenCalled()
  })

  it("names the part of its issue a sorted bill is in, and links to its page there", async () => {
    // H1573 is under "Other housing bills", and H5000 under zoning
    // (functions/src/shared/sortedBills/194/housing.txt).
    const { rerender } = render(
      <PartOfThread
        bill={bill("H5000")}
        thread={{
          href: "/issues/194/housing/5598/H5000",
          issueKey: "housing",
          eventId: 5598,
          heard: "H5000"
        }}
      />
    )
    expect(
      await screen.findByRole("link", {
        name: "Zoning and building more homes"
      })
    ).toHaveAttribute("href", "/issues/194/housing/5367")
    expect(proposalLink()).toHaveAttribute(
      "href",
      "/issues/194/housing/5367/H5000"
    )
    const other = bill("H1573", {
      currentCommittee: { id: "J28", name: "Housing" }
    })
    rerender(<PartOfThread bill={other} thread={null} />)
    expect(
      await screen.findByRole("link", { name: "sub_issue.other.name" })
    ).toHaveAttribute("href", "/issues/194/housing/other")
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
    expect(proposalLink()).not.toBeInTheDocument()
    expect(mockGetDoc).not.toHaveBeenCalled()
  })

  it("does not link to a proposal page under another session's hearing", async () => {
    // The bill's record names the hearing of an earlier session's bill of
    // the same number: this session has no page under that hearing.
    mockDocs["events/hearing-4626"] = hearing(193)
    await renderTrail(bill("H9078", { hearingIds: ["hearing-4626"] }))
    expect(
      screen.getByRole("link", { name: `catalog.issues.${issue.key}` })
    ).toBeInTheDocument()
    expect(proposalLink()).not.toBeInTheDocument()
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
    await renderTrail(bill("H9078", { hearingIds: ["hearing-4626"] }))
    expect(proposalLink()).toHaveAttribute(
      "href",
      `/issues/194/${issue.key}/5114/H9078`
    )
    // Asked for this bill, in its own session.
    expect(mockSearch).toHaveBeenCalledTimes(1)
    expect(mockSearch.mock.calls[0][0][0].filter_by).toBe(
      "court:=194 && billNumbers:=H9078"
    )
  })

  it("shows the issue alone where the hearings search can't be reached", async () => {
    mockDocs["events/hearing-4626"] = hearing(193)
    mockSearch.mockRejectedValueOnce(new Error("search is down"))
    await renderTrail(bill("H9078", { hearingIds: ["hearing-4626"] }))
    expect(
      screen.getByRole("link", { name: `catalog.issues.${issue.key}` })
    ).toBeInTheDocument()
    expect(proposalLink()).not.toBeInTheDocument()
  })

  it("follows a later number to the bill heard in its own session", async () => {
    mockDocs["events/hearing-4626"] = hearing(193)
    mockDocs["events/hearing-5114"] = hearing(194)
    mockBills.H9078 = bill("H9078", { hearingIds: ["hearing-4626"] })
    mockBills.H9080 = bill("H9080", { hearingIds: ["hearing-5114"] })
    await renderTrail(
      bill("H9746", {
        history: [
          { Date: "", Branch: "House", Action: "New draft of H9078 and H9080" }
        ]
      })
    )
    expect(proposalLink()).toHaveAttribute(
      "href",
      `/issues/194/${issue.key}/5114/H9080`
    )
  })
})
