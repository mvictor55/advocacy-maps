import "@testing-library/jest-dom"
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within
} from "@testing-library/react"
import { Bill, Testimony } from "components/db"
import { Timestamp } from "firebase/firestore"
import { Provider } from "react-redux"
import configureStore from "redux-mock-store"
import { thunk } from "redux-thunk"
import { BillPageV2 } from "./BillPageV2"

const routerState = {
  pathname: "/bills/[court]/[billId]",
  asPath: "/bills/194/H4746",
  query: { court: "194", billId: "H4746" } as Record<string, string>,
  push: jest.fn()
}

jest.mock("next/router", () => ({
  useRouter: () => routerState
}))

const baseFlags = {
  notifications: true,
  billTracker: false,
  lobbyingTable: false,
  hearingsAndTranscriptions: true,
  billPageV2: true,
  oneBillTracker: false,
  billVotes: false,
  issuePages: false,
  issuesEverywhere: false,
  legislatorBrief: false,
  billPageJumpLinks: false,
  legislators: false,
  committeePages: false,
  formLetterGroups: false
}
// Tests that turn a flag on set it here; it is put back after each test.
const mockFlags: Record<string, boolean> = { ...baseFlags }
jest.mock("components/featureFlags", () => ({
  useFlags: () => mockFlags
}))

// The AI disclaimer's text is markup in the translation file.
jest.mock("components/bill/SmartDisclaimer", () => ({
  SmartDisclaimer: () => null
}))

// The trail reads the bill's thread from the database in the browser. A
// test that needs a thread sets it here, and one that needs the reading
// still under way says so; both are put back after each test.
let mockThread: {
  heard: string
  issueKey?: string
  eventId?: number
} | null = null
let mockThreadRead = true
jest.mock("components/issues/PartOfThread", () => ({
  useHasProposal: (_bill: unknown, enabled: boolean) => enabled,
  useThreadRead: (_bill: unknown, enabled: boolean) => ({
    thread: enabled && mockThreadRead ? mockThread : null,
    read: enabled && mockThreadRead
  }),
  PartOfThread: ({
    bill,
    thread
  }: {
    bill: { id: string }
    thread?: { heard: string } | null
  }) => (
    <p data-testid="part-of-thread" data-thread={thread?.heard}>
      {bill.id}
    </p>
  )
}))

// Committee names come from the committee documents; none in tests. A test
// that needs a document sets it here by its path; cleared after each test.
const mockDocs: Record<string, unknown> = {}
jest.mock("components/db/common", () => ({
  ...jest.requireActual("components/db/common"),
  loadDoc: async (path: string) => mockDocs[path]
}))

// next/head renders nothing under jsdom; render its children in place.
jest.mock("next/head", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>
}))

const mockTestimony: Testimony[] = []
// Set where the hearings a bill's record names are another session's: none
// of them is the bill's own. Cleared after each test.
let mockOtherSessionHearings = false
jest.mock("./useBillHearings", () => {
  const actual = jest.requireActual("./useBillHearings")
  return {
    ...actual,
    useBillHearings: (ids: string[] | undefined, _court: number) => ({
      hearings:
        ids?.length && !mockOtherSessionHearings
          ? [
              {
                eventId: 5452,
                court: 194,
                date: "2025-05-21T10:00:00.000-04:00",
                committeeName:
                  "Joint Committee on Advanced Information Technology, the Internet and Cybersecurity",
                committeeCode: "J33",
                agenda: [
                  { BillNumber: "H78", GeneralCourtNumber: 194 },
                  { BillNumber: "H80", GeneralCourtNumber: 194 },
                  { BillNumber: "H86", GeneralCourtNumber: 194 }
                ],
                hasVideo: true
              }
            ]
          : [],
      loading: false,
      error: undefined
    })
  }
})
// Set where the testimony has not come back; cleared after each test.
let mockTestimonyIs: "loaded" | "loading" | "failed" = "loaded"
const mockMostLoaded = 5
jest.mock("./useAllBillTestimony", () => ({
  MAX_TESTIMONY: 5,
  useAllBillTestimony: () => ({
    testimony: mockTestimonyIs === "loaded" ? [...mockTestimony] : undefined,
    loading: mockTestimonyIs === "loading",
    error: mockTestimonyIs === "failed" ? Error("no") : undefined
  })
}))

// The proposal the bill is a number of, where a test needs one.
let mockProposal: Record<string, unknown> | null = null
jest.mock("components/issues/proposalNow", () => ({
  readProposalNow: async () => mockProposal
}))

// What to follow has tests of its own (FollowChoices.test.tsx).
jest.mock("./FollowChoices", () => ({
  FollowChoices: ({
    proposal,
    joins
  }: {
    proposal?: { id: string }
    joins: boolean
  }) => (
    <p data-testid="follow-choices">
      {proposal?.id ?? "reading"}
      {joins && " and any that joins"}
    </p>
  )
}))

jest.mock("./BillTestimonyCard", () => ({
  BillTestimonyCard: ({
    testimony,
    shared,
    letter
  }: {
    testimony: Testimony
    shared?: number
    letter?: { senders: Testimony[]; atLeast: boolean }
  }) => (
    <article data-testid="card">
      {testimony.fullName}
      {shared && shared > 1 ? ` shared:${shared}` : ""}
      {letter ? ` sent by:${letter.senders.map(s => s.fullName)}` : ""}
    </article>
  )
}))

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts && "count" in opts ? `${key}:${opts.count}` : key,
    i18n: { language: "en" }
  })
}))

// A phone-width window, for the tests that set it.
let mockPhone = false
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: jest.fn().mockImplementation((query: string) => ({
    matches: mockPhone && query === "(max-width: 767.98px)",
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn()
  }))
})

// H4746 of the 194th as stored in the dev database: a committee new draft
// with no hearing or testimony of its own.
const newDraft: Bill = {
  id: "H4746",
  court: 194,
  content: {
    BillNumber: "H4746",
    DocketNumber: "",
    Title: "An Act establishing the Massachusetts consumer data privacy act",
    LegislationTypeName: "Bill",
    Pinslip: "",
    PrimarySponsor: {
      Id: "J33",
      Name: "Joint Committee on Advanced Information Technology, the Internet and Cybersecurity",
      Type: 2
    },
    Cosponsors: [],
    GeneralCourtNumber: 194,
    DocumentText: "SECTION 1. Chapter 93 of the General Laws is hereby amended"
  },
  cosponsorCount: 0,
  testimonyCount: 0,
  endorseCount: 0,
  opposeCount: 0,
  neutralCount: 0,
  fetchedAt: new Timestamp(1763400000, 0),
  history: [
    {
      Date: "2025-11-17T00:00:00",
      Branch: "House",
      Action:
        "Reported from the committee on Advanced Information Technology, the Internet and Cybersecurity"
    },
    {
      Date: "2025-11-17T00:00:00",
      Branch: "House",
      Action: "New draft of H78, H80, H86, H96, H103 and H104"
    },
    {
      Date: "2025-11-17T00:00:00",
      Branch: "House",
      Action:
        "Bill reported favorably by committee and referred to the committee on House Ways and Means"
    }
  ],
  currentCommittee: { id: "H33", name: "House Committee on Ways and Means" }
}

const heard: Bill = {
  ...newDraft,
  id: "H78",
  content: {
    ...newDraft.content,
    BillNumber: "H78",
    Title: "An Act relative to consumer data privacy",
    PrimarySponsor: { Id: "TFB1", Name: "Tricia Farley-Bouvier", Type: 1 },
    Cosponsors: [
      { Id: "TFB1", Name: "Tricia Farley-Bouvier", Type: 1 },
      { Id: "HLB1", Name: "Hannah Bowen", Type: 1 },
      { Id: "JCD1", Name: "James C. Arena-DeRosa", Type: 1 }
    ]
  },
  cosponsorCount: 3,
  testimonyCount: 4,
  endorseCount: 3,
  opposeCount: 1,
  hearingIds: ["hearing-5452"],
  history: [
    {
      Date: "2025-02-27T00:00:00",
      Branch: "House",
      Action:
        "Referred to the committee on Advanced Information Technology, the Internet and Cybersecurity"
    },
    {
      Date: "2025-05-14T00:00:00",
      Branch: "Joint",
      Action: "Hearing scheduled for 05/21/2025 from 10:00 AM-02:00 PM in A-2"
    },
    {
      Date: "2025-11-17T00:00:00",
      Branch: "House",
      Action: "Accompanied a new draft, see H4746"
    }
  ],
  currentCommittee: {
    id: "J33",
    name: "Joint Committee on Advanced Information Technology, the Internet and Cybersecurity"
  }
}

const letter = (
  id: string,
  authorUid: string,
  position: Testimony["position"],
  content: string,
  millis: number
) =>
  ({
    id,
    billId: "H78",
    court: 194,
    authorUid,
    authorDisplayName: authorUid,
    fullName: authorUid,
    authorRole: "user",
    position,
    content,
    publishedAt: Timestamp.fromMillis(millis),
    version: 1
  } as unknown as Testimony)

const form =
  "Dear committee, I support this bill because consumer data privacy is overdue and residents deserve to know what is collected, to correct it and to delete it. Please report it favorably so the House can vote this session. Thank you for your service."

/** One testimony on `heard`, by its author's name. */
const said = (
  who: string,
  position: Testimony["position"] = "endorse",
  over: Partial<Testimony> = {}
) => ({ ...letter(who, who, position, `${who}'s own words.`, 1000), ...over })

/** What the page finds filed on the bill. */
const file = (...items: Testimony[]) =>
  mockTestimony.splice(0, mockTestimony.length, ...items)

const mockStore = configureStore([thunk])

function renderPage(bill: Bill, tab?: string) {
  routerState.asPath = `/bills/194/${bill.id}${tab ? `?tab=${tab}` : ""}`
  routerState.query = tab
    ? { court: "194", billId: bill.id, tab }
    : { court: "194", billId: bill.id }
  const store = mockStore({
    auth: { authenticated: false, user: null, claims: null },
    publish: { service: {}, showThankYou: false, bill }
  })
  return render(
    <Provider store={store}>
      <BillPageV2 bill={bill} />
    </Provider>
  )
}

/** A section's tab. */
const tabOf = (key: string) =>
  screen.getByRole("link", { name: new RegExp(`tabs\\.${key}`) })

describe("BillPageV2", () => {
  afterEach(() => {
    Object.assign(mockFlags, baseFlags)
    for (const path of Object.keys(mockDocs)) delete mockDocs[path]
    mockThread = null
    mockThreadRead = true
    mockProposal = null
    mockTestimonyIs = "loaded"
    file()
    mockOtherSessionHearings = false
    mockPhone = false
    window.location.hash = ""
  })

  it("shows the header and tabs for a heard bill", () => {
    file(said("Alex"), said("Blake"), said("Casey"), said("Drew", "oppose"))
    renderPage(heard)
    expect(
      screen.getByRole("heading", { level: 1, name: heard.content.Title })
    ).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "H.78" })).toHaveAttribute(
      "href",
      "https://malegislature.gov/Bills/194/H78"
    )
    // The site's breadcrumb, with the way back to the list of bills.
    const crumbs = screen.getByRole("navigation", { name: "breadcrumbLabel" })
    expect(
      within(crumbs).getByRole("link", { name: "billPage:breadcrumb.bills" })
    ).toHaveAttribute("href", "/bills")
    expect(within(crumbs).getByText("H.78")).toHaveAttribute(
      "aria-current",
      "page"
    )
    expect(screen.getByText("Tricia Farley-Bouvier")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "billPage:header.cosponsors:2" })
    ).toBeInTheDocument()
    // The header leads with the plain-language status and keeps the
    // Legislature's latest action beside it.
    // It is said there alone, and not again under the steps of Where it
    // stands.
    expect(screen.getAllByText("billStatus:named.continuesAs")).toHaveLength(1)
    expect(screen.getByRole("link", { name: "H.4746" })).toHaveAttribute(
      "href",
      "/bills/194/H4746"
    )
    expect(
      screen.getByText(/Accompanied a new draft, see H4746/)
    ).toBeInTheDocument()
    // Where it stands: heard in committee, and the frozen bill continues as
    // H.4746. The steps are named in the one set of words every page uses.
    expect(screen.getByText("stands.title")).toBeInTheDocument()
    expect(screen.getByRole("listitem", { current: "step" })).toHaveTextContent(
      "billStatus:stage.heard"
    )
    // The steps not reached fold into one line at phone width.
    expect(screen.getByText(/stands.remaining/)).toBeInTheDocument()

    const nav = screen.getByRole("navigation", { name: "tabs.ariaLabel" })
    const tabs = within(nav).getAllByRole("link")
    expect(tabs.map(a => a.textContent)).toEqual([
      "tabs.overview",
      "tabs.testimony4",
      "tabs.hearing1",
      // Nothing in it to count, so no number.
      "tabs.history",
      "tabs.text"
    ])
    expect(tabs[0]).toHaveAttribute("aria-current", "page")

    // Overview: the stance bar, with the counts of the testimony loaded.
    expect(screen.getAllByRole("img", { name: "stance.label" })).toHaveLength(1)
    expect(screen.getByText("billPage:stance.count:4")).toBeInTheDocument()
  })

  it("names the Bill Tracker's stages in the words of Where it stands", async () => {
    mockFlags.billTracker = true
    mockDocs["/billTracker/194-H4746"] = {
      id: "H4746",
      court: 194,
      prediction: { status: "First Chamber" }
    }
    const { container } = renderPage(newDraft)
    await screen.findByText("bill.bill_tracker")
    expect(
      [...container.querySelectorAll(".stage-title")].map(e => e.textContent)
    ).toEqual([
      "billStatus:stage.filed",
      "billStatus:stage.inCommittee",
      "billStatus:stage.secondCommittee",
      "billStatus:stage.advanced",
      "billStatus:stage.passedOne",
      "billStatus:stage.law"
    ])
    // The same step, in the same words, as the header and Where it stands.
    expect(
      screen.getAllByText("billStatus:stage.advanced").length
    ).toBeGreaterThanOrEqual(3)
    expect(screen.queryByText("First Chamber")).not.toBeInTheDocument()
    // With the one-tracker proposal off, both are on the page, as before.
    expect(screen.getAllByText("stands.title")).toHaveLength(1)
  })

  describe("one tracker (the oneBillTracker proposal)", () => {
    const tracked = (status: string, label?: string) => {
      mockFlags.billTracker = true
      mockDocs["/billTracker/194-H4746"] = {
        id: "H4746",
        court: 194,
        prediction: { status },
        ...(label ? { label: { status: label, attribution: "a person" } } : {})
      }
    }
    const trackerShown = () => screen.findByText("bill.bill_tracker")
    const trackerGone = async () => {
      // Give the tracker's record time to load, had it been asked for.
      await act(async () => {})
      expect(screen.queryByText("bill.bill_tracker")).not.toBeInTheDocument()
    }

    it("shows Where it stands alone on the Overview", async () => {
      tracked("First Chamber")
      mockFlags.oneBillTracker = true
      renderPage(newDraft)
      expect(screen.getAllByText("stands.title")).toHaveLength(1)
      await trackerGone()
    })

    it("puts Where it stands beside the other tabs, where the Bill Tracker was", async () => {
      tracked("First Chamber")
      mockFlags.oneBillTracker = true
      renderPage(newDraft, "history")
      expect(screen.getAllByText("stands.title")).toHaveLength(1)
      // What the Bill Tracker called "Second Committee" is told here too.
      expect(
        screen.getByText("billStatus:named.secondCommittee")
      ).toBeInTheDocument()
      await trackerGone()
    })

    it("leaves the other tabs as they were where the proposal is off", async () => {
      tracked("First Chamber")
      renderPage(newDraft, "history")
      expect(screen.queryByText("stands.title")).not.toBeInTheDocument()
      expect(await trackerShown()).toBeInTheDocument()
    })

    it("keeps the Bill Tracker for a document Where it stands has no steps for", async () => {
      tracked("Bill Introduced")
      mockFlags.oneBillTracker = true
      renderPage({
        ...newDraft,
        content: { ...newDraft.content, LegislationTypeName: "Amendment" }
      })
      expect(screen.queryByText("stands.title")).not.toBeInTheDocument()
      expect(await trackerShown()).toBeInTheDocument()
    })

    it("says what a person checked by hand, which the Bill Tracker showed", async () => {
      tracked("First Chamber", "Second Chamber")
      mockFlags.oneBillTracker = true
      renderPage(newDraft)
      expect(
        await screen.findByText("stands.checkedByPerson")
      ).toBeInTheDocument()
      await trackerGone()
    })

    it("says nothing of a hand check where there is none, or the proposal is off", async () => {
      tracked("First Chamber")
      mockFlags.oneBillTracker = true
      const first = renderPage(newDraft)
      await trackerGone()
      expect(
        screen.queryByText("stands.checkedByPerson")
      ).not.toBeInTheDocument()
      first.unmount()

      tracked("First Chamber", "Second Chamber")
      mockFlags.oneBillTracker = false
      renderPage(newDraft)
      expect(await trackerShown()).toBeInTheDocument()
      expect(
        screen.queryByText("stands.checkedByPerson")
      ).not.toBeInTheDocument()
    })

    it("shows it once on the long phone page, with no tracker at the foot", async () => {
      tracked("First Chamber")
      mockFlags.oneBillTracker = true
      mockFlags.billPageJumpLinks = true
      mockPhone = true
      renderPage(newDraft)
      expect(screen.getAllByText("stands.title")).toHaveLength(1)
      await trackerGone()
    })
  })

  it("lists the hearing with its date, committee and the bills heard with it", () => {
    renderPage(heard, "hearing")
    expect(screen.getByText("hearing.dateTime")).toBeInTheDocument()
    // The committee is linked in the header (current committee) and in the
    // hearing row.
    const committeeLinks = screen.getAllByRole("link", {
      name: /Joint Committee on Advanced/
    })
    expect(committeeLinks).toHaveLength(2)
    committeeLinks.forEach(a =>
      expect(a).toHaveAttribute(
        "href",
        "https://malegislature.gov/Committees/Detail/J33"
      )
    )
    expect(
      screen.getByRole("link", { name: "hearing.videoAndTranscript" })
    ).toHaveAttribute("href", "/hearing/5452")
    // Heard with: the other bills on the agenda, not this one.
    expect(screen.getByText(/hearing.heardWith:2/)).toBeInTheDocument()
    const hearingPanel = screen
      .getByRole("heading", { name: "billPage:hearing.title" })
      .closest("section")!
    expect(
      within(hearingPanel).getByRole("link", { name: "H.80" })
    ).toHaveAttribute("href", "/bills/194/H80")
    expect(
      within(hearingPanel).queryByRole("link", { name: "H.78" })
    ).toBeNull()
    // The header also says so, and links to the tab.
    expect(
      screen.getByRole("link", { name: "billPage:header.heardWith:2" })
    ).toHaveAttribute("href", "/bills/194/H78?tab=hearing")
  })

  it("links committees to MAPLE's pages for them where those are on", () => {
    mockFlags.committeePages = true
    renderPage(heard, "hearing")
    const committeeLinks = screen.getAllByRole("link", {
      name: /Joint Committee on Advanced/
    })
    expect(committeeLinks).toHaveLength(2)
    committeeLinks.forEach(a =>
      expect(a).toHaveAttribute("href", "/committees/194/J33")
    )
  })

  it("falls back to the bill history for a session without hearing documents", () => {
    const older: Bill = {
      ...heard,
      id: "H10",
      court: 193,
      hearingIds: undefined,
      history: [
        {
          Date: "2023-02-16T00:00:00",
          Branch: "House",
          Action: "Referred to the committee on Education"
        },
        {
          Date: "2023-05-01T00:00:00",
          Branch: "Joint",
          Action:
            "Hearing scheduled for 05/08/2023 from 10:00 AM-01:00 PM in A-2"
        }
      ]
    }
    renderPage(older, "hearing")
    expect(screen.getByText("billPage:hearing.fromHistory")).toBeInTheDocument()
    expect(screen.getByText("hearing.scheduledFor")).toBeInTheDocument()
    expect(
      screen.queryByRole("link", { name: /videoAndTranscript/ })
    ).toBeNull()
    expect(tabOf("hearing")).toHaveTextContent("tabs.hearing1")
  })

  it("explains a new draft instead of claiming no hearing", () => {
    renderPage(newDraft, "hearing")
    expect(screen.getByText(/billPage:header.newDraftOf/)).toBeInTheDocument()
    expect(screen.getByText(/hearing.newDraft.before/)).toBeInTheDocument()
    expect(screen.queryByText("billPage:hearing.noneRecorded")).toBeNull()
    // The header links every bill; the hearing note links the first two and
    // counts the rest.
    const hearingPanel = screen
      .getByRole("heading", { name: "billPage:hearing.title" })
      .closest("section")!
    expect(screen.getAllByRole("link", { name: "H.103" })).toHaveLength(1)
    expect(
      within(hearingPanel).getByRole("link", { name: "H.78" })
    ).toHaveAttribute("href", "/bills/194/H78")
    expect(
      within(hearingPanel).queryByRole("link", { name: "H.103" })
    ).toBeNull()
    expect(
      within(hearingPanel).getByText(/common:bill.and_others:4/)
    ).toBeInTheDocument()
  })

  it("names the document type instead of claiming an order had no hearing", () => {
    const order: Bill = {
      ...newDraft,
      id: "H2025",
      content: {
        ...newDraft.content,
        BillNumber: "H2025",
        LegislationTypeName: "Order",
        Title:
          "Order relative to the adoption of permanent Rules of the House of Representatives"
      },
      history: [
        {
          Date: "2025-02-25T00:00:00",
          Branch: "House",
          Action: "Order adopted - 128 YEAS to 23 NAYS (See YEA and NAY No. 24)"
        }
      ]
    }
    renderPage(order, "hearing")
    expect(screen.getByText("hearing.otherType")).toBeInTheDocument()
    expect(screen.queryByText("billPage:hearing.noneRecorded")).toBeNull()
    expect(tabOf("history")).toHaveTextContent("tabs.history1")
  })

  it("filters the Testimony tab from the URL and says what is showing", () => {
    file(
      letter("a", "Alex", "endorse", form, 3000),
      letter("b", "Blake", "oppose", "No.", 2000),
      letter("c", "Casey", "oppose", "Also no.", 1000)
    )
    routerState.asPath = "/bills/194/H78?position=oppose"
    routerState.query = { court: "194", billId: "H78", position: "oppose" }
    const store = mockStore({
      auth: { authenticated: false, user: null, claims: null },
      publish: { service: {}, showThankYou: false, bill: heard }
    })
    render(
      <Provider store={store}>
        <BillPageV2 bill={heard} />
      </Provider>
    )
    // A filter link opens the Testimony tab.
    expect(
      screen.getByRole("link", { name: /tabs.testimony/ })
    ).toHaveAttribute("aria-current", "page")
    const banner = screen.getByRole("status")
    expect(banner).toHaveTextContent("billPage:stance.oppose")
    expect(banner).toHaveTextContent("billPage:testimony.showingCount")
    expect(screen.getAllByTestId("card").map(c => c.textContent)).toEqual([
      "Blake",
      "Casey"
    ])
  })

  it("shows a few letters on the Overview, form letters once", () => {
    file(
      letter("a", "Alex", "endorse", form, 5000),
      letter(
        "b",
        "Blake",
        "endorse",
        form.replace("Thank you", "Thanks"),
        4000
      ),
      letter("c", "Casey", "oppose", "No.", 3000),
      letter("d", "Alex", "endorse", "An earlier letter.", 2000),
      letter("e", "Drew", "neutral", "Questions remain.", 1000)
    )
    renderPage(heard)
    expect(screen.getAllByTestId("card").map(c => c.textContent)).toEqual([
      "Alex shared:2",
      "Casey",
      "Drew"
    ])
    expect(screen.getAllByText("billPage:overview.seeAll:5")).toHaveLength(1)
  })

  it("lists a form letter once with who sent it, and still counts everyone", () => {
    mockFlags.formLetterGroups = true
    file(
      letter("a", "Alex", "endorse", form, 5000),
      letter("b", "Blake", "endorse", form.toUpperCase(), 4000),
      letter("c", "Casey", "oppose", form, 3000),
      letter("d", "Drew", "endorse", `${form} I mean it.`, 2000),
      letter("e", "Ellis", "endorse", form, 1000)
    )
    const cards = () =>
      screen.getAllByTestId("card").map(card => card.textContent)
    const { unmount } = renderPage(heard)
    // The preview still folds the near-identical, but counts only the same.
    expect(cards()).toEqual(["Alex sent by:Alex,Blake,Ellis"])
    unmount()

    renderPage(heard, "testimony")
    // The same words sent against the bill are not the same letter.
    expect(cards()).toEqual(["Alex sent by:Alex,Blake,Ellis", "Casey", "Drew"])
    expect(screen.getByText(/formLetter\.summary:1/)).toBeInTheDocument()
  })

  it("lists the roll calls the history cites and opens the one in the URL", () => {
    const enacted: Bill = {
      ...heard,
      id: "H4240",
      content: {
        ...heard.content,
        BillNumber: "H4240",
        CommitteeRecommendations: [
          {
            Action: "Favorable",
            Committee: { CommitteeCode: "H34", GeneralCourtNumber: 194 },
            Votes: [
              {
                Question: "Committee Poll",
                Date: "2025-06-01T10:00:00",
                Vote: [
                  {
                    Favorable: [
                      { GeneralCourtNumber: 194, MemberCode: "AAA1" }
                    ],
                    ReserveRight: [
                      { GeneralCourtNumber: 194, MemberCode: "BBB1" }
                    ]
                  }
                ]
              }
            ]
          }
        ]
      } as Bill["content"],
      hearingIds: undefined,
      history: [
        {
          Date: "2025-06-30T00:00:00",
          Branch: "House",
          Action: "Enacted - 139 YEAS to 6 NAYS (See YEA and NAY No. 62)"
        },
        {
          Date: "2025-06-30T00:00:00",
          Branch: "Senate",
          Action: "Enacted and laid before the Governor"
        },
        {
          Date: "2025-10-23T00:00:00",
          Branch: "Senate",
          Action:
            "Item 0330-0300 passed over veto -see Roll Call #75 (Yeas 35 to Nays 3)"
        },
        {
          Date: "2025-10-08T00:00:00",
          Branch: "House",
          Action:
            "Quorum Roll Call - 149 YEAS to 0 NAYS (See YEA and NAY No. 249)"
        }
      ]
    }
    routerState.asPath = "/bills/194/H4240?rc=senate-75"
    routerState.query = { court: "194", billId: "H4240", rc: "senate-75" }
    const store = mockStore({
      auth: { authenticated: false, user: null, claims: null },
      publish: { service: {}, showThankYou: false, bill: enacted }
    })
    render(
      <Provider store={store}>
        <BillPageV2 bill={enacted} />
      </Provider>
    )
    // A roll-call link opens History & votes.
    expect(screen.getByRole("link", { name: /tabs.history/ })).toHaveAttribute(
      "aria-current",
      "page"
    )
    // Two floor votes and the committee's are counted; the quorum call is
    // listed but not counted.
    expect(tabOf("history")).toHaveTextContent("tabs.history3")
    expect(screen.getByText("votes.quorumCall")).toBeInTheDocument()
    const open = document.querySelector("details[open]")!
    expect(open).toHaveAttribute("id", "rc-senate-75")
    expect(open).toHaveTextContent("Item 0330-0300 passed over veto")
    expect(
      within(open as HTMLElement).getByRole("link", { name: /votes.pdf/ })
    ).toHaveAttribute(
      "href",
      "https://malegislature.gov/RollCall/194/SenateRollCall75.pdf"
    )
    // Reserving a right is said once, as the term it is.
    expect(screen.getAllByText(/reserved/i)).toHaveLength(1)
    // The committee's report, with members by their vote on the report.
    expect(screen.getByText(/votes.actions.favorable/)).toBeInTheDocument()
    expect(screen.getByText("votes.forReport:1")).toBeInTheDocument()
    expect(screen.getByText(/votes.branchRule/)).toBeInTheDocument()
    expect(screen.getByText(/votes.reserved:1/)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "AAA1" })).toHaveAttribute(
      "href",
      "https://malegislature.gov/Legislators/Profile/AAA1"
    )
  })

  it("sends the sponsor's name to the legislature's site while MAPLE's legislator pages are off", () => {
    renderPage(heard)
    expect(
      screen.getByRole("link", { name: "Tricia Farley-Bouvier" })
    ).toHaveAttribute(
      "href",
      "https://malegislature.gov/Legislators/Profile/TFB1"
    )
  })

  it("sends the sponsor's name to MAPLE's page for them where those are on", async () => {
    mockFlags.legislators = true
    mockDocs["/generalCourts/194/members/TFB1"] = {
      content: { MemberCode: "TFB1", Name: "Tricia Farley-Bouvier" }
    }
    renderPage(heard)
    await waitFor(() =>
      expect(
        screen.getByRole("link", { name: "Tricia Farley-Bouvier" })
      ).toHaveAttribute("href", "/legislators/194/TFB1")
    )
  })

  it("keeps the legislature's site for a sponsor MAPLE has no page for", async () => {
    mockFlags.legislators = true
    renderPage(heard)
    // The lookup comes back empty.
    await act(async () => {})
    expect(
      screen.getByRole("link", { name: "Tricia Farley-Bouvier" })
    ).toHaveAttribute(
      "href",
      "https://malegislature.gov/Legislators/Profile/TFB1"
    )
  })

  it("says when a committee reported without a recorded vote", () => {
    const reported: Bill = {
      ...heard,
      content: {
        ...heard.content,
        CommitteeRecommendations: [
          {
            Action: "Accompanied",
            Committee: { CommitteeCode: "J29", GeneralCourtNumber: 194 },
            Votes: []
          }
        ]
      } as Bill["content"]
    }
    renderPage(reported, "history")
    expect(screen.getByText("votes.reportedNoVote")).toBeInTheDocument()
    expect(screen.getByText("votes.noRollCalls")).toBeInTheDocument()
  })

  it("titles the page after the bill", () => {
    renderPage(heard)
    expect(document.querySelector("title")).toHaveTextContent(
      "billPage:head.title"
    )
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute(
      "content",
      "billPage:head.description"
    )
  })

  it("shows the trail to the bill's issue and proposal where issue pages are on", () => {
    renderPage(heard)
    expect(screen.queryByTestId("part-of-thread")).not.toBeInTheDocument()

    mockFlags.issuePages = true
    renderPage(heard)
    expect(screen.getByTestId("part-of-thread")).toHaveTextContent("H78")
  })

  describe("a bill with no hearing of its own", () => {
    const proposal = "/issues/194/proposals/H78"
    const heardAs = () => screen.queryAllByTestId("heard-as")

    it("says the proposal's hearing was under another number, and opens the proposal", () => {
      mockFlags.issuePages = true
      mockThread = { heard: "H78" }
      const overview = renderPage(newDraft)
      expect(heardAs()).toHaveLength(1)
      expect(
        within(heardAs()[0]).getByRole("link", { name: "hearing.heardAsLink" })
      ).toHaveAttribute("href", proposal)
      // "0" would read as never heard.
      expect(tabOf("hearing")).toHaveTextContent(/^tabs\.hearing$/)
      // The trail is given the same thread: it is read once.
      expect(screen.getByTestId("part-of-thread")).toHaveAttribute(
        "data-thread",
        "H78"
      )
      overview.unmount()

      renderPage(newDraft, "hearing")
      expect(heardAs()).toHaveLength(1)
    })

    it("says nothing of another number until a proposal is found, or where issue pages are off", () => {
      mockFlags.issuePages = true
      const unread = renderPage(newDraft, "hearing")
      expect(heardAs()).toHaveLength(0)
      expect(tabOf("hearing")).toHaveTextContent(/^tabs\.hearing$/)
      unread.unmount()

      mockFlags.issuePages = false
      mockThread = { heard: "H78" }
      renderPage(newDraft, "hearing")
      expect(heardAs()).toHaveLength(0)
    })

    it("counts a heard bill's own hearings, whatever proposal it is part of", () => {
      mockFlags.issuePages = true
      mockThread = { heard: "H78" }
      renderPage(heard, "hearing")
      expect(tabOf("hearing")).toHaveTextContent("tabs.hearing1")
      expect(heardAs()).toHaveLength(0)
    })
  })

  describe("what to follow", () => {
    const choices = () => screen.queryByTestId("follow-choices")

    it("is the proposal or the bill, signed out too", async () => {
      mockFlags.issuePages = true
      mockProposal = { id: "H4746", numbers: ["H4746"], now: {} }
      renderPage(newDraft)
      expect(choices()).toHaveTextContent("reading")
      await waitFor(() => expect(choices()).toHaveTextContent(/^H4746$/))
    })

    it("speaks of bills that join only with the flag for it on", async () => {
      Object.assign(mockFlags, { issuePages: true, proposalUpdates: true })
      mockProposal = { id: "H4746", numbers: ["H4746"], now: {} }
      renderPage(newDraft)
      await waitFor(() =>
        expect(choices()).toHaveTextContent("H4746 and any that joins")
      )
    })

    it("is as it was for a bill with no proposal, and with the flag off", async () => {
      const { unmount } = renderPage(newDraft)
      expect(choices()).toBeNull()
      unmount()
      mockFlags.issuePages = true
      mockProposal = null
      renderPage(newDraft)
      await waitFor(() => expect(choices()).toBeNull())
    })
  })

  describe("a bill whose proposal has moved on", () => {
    const now = {
      court: 194,
      id: "H4746",
      title: "An Act establishing the Massachusetts data privacy act",
      own: ["H4746"],
      numbers: ["H4746", "S2619"],
      now: { id: "S2619", stage: "conference", end: null, went: [] },
      last: "2026-06-17T00:00:00",
      moved: true,
      sameText: false
    }
    beforeEach(() => {
      mockFlags.issuePages = true
      mockThread = {
        heard: "H78",
        eventId: 5114
      }
      jest.useFakeTimers({
        now: Date.parse("2026-12-01T12:00:00Z"),
        doNotFake: ["setTimeout", "setInterval", "queueMicrotask", "nextTick"]
      })
    })
    afterEach(() => jest.useRealTimers())

    it("says where this number sits and where the proposal is now, and links to that number", async () => {
      mockProposal = now
      renderPage(newDraft)
      const lines = await screen.findByTestId("proposal-now")
      expect(lines).toHaveTextContent("header.thisBill")
      expect(lines).toHaveTextContent("billStatus:stage.advanced")
      expect(lines).toHaveTextContent("header.proposalNow")
      expect(lines).toHaveTextContent("billStatus:named.wentToConference")
      expect(lines).toHaveTextContent("Jun 17, 2026")
      expect(
        within(lines).getByRole("link", { name: "S.2619" })
      ).toHaveAttribute("href", "/bills/194/S2619")
      // The testimony panel sends new testimony there too.
      expect(screen.getByText("panel.writesOn.signIn")).toBeInTheDocument()
    })

    it("says so where it is one with the same text that went further", async () => {
      mockProposal = { ...now, sameText: true }
      renderPage(newDraft)
      expect(await screen.findByTestId("proposal-now")).toHaveTextContent(
        "header.sameText"
      )
    })

    it("stops pointing at a number that became law", async () => {
      mockProposal = { ...now, now: { ...now.now, stage: "law" } }
      renderPage(newDraft)
      expect(await screen.findByTestId("proposal-now")).toHaveTextContent(
        "billStatus:stage.law"
      )
      expect(screen.getByText("panel.signedOut.title")).toBeInTheDocument()
    })

    it("shows the bill's own status alone on the number that carries it, or where it can't be read", async () => {
      for (const proposal of [{ ...now, moved: false }, null]) {
        mockProposal = proposal
        const page = renderPage(newDraft)
        await act(async () => {})
        expect(screen.queryByTestId("proposal-now")).not.toBeInTheDocument()
        expect(screen.getByText("panel.signedOut.title")).toBeInTheDocument()
        page.unmount()
      }
    })
  })

  describe("counts", () => {
    const cosign = (
      who: string,
      position: Testimony["position"],
      content = ""
    ) =>
      said(who, position, {
        content,
        cosignOfId: "alex",
        cosignOfAuthorUid: "Alex"
      })

    it("are of the testimony the page loaded, whatever the bill's record says", () => {
      file(said("Alex"), said("Blake"), said("Casey", "oppose"))
      renderPage({ ...heard, testimonyCount: 10, opposeCount: 1 }, "testimony")
      expect(tabOf("testimony")).toHaveTextContent("tabs.testimony3")
      expect(screen.getAllByTestId("card")).toHaveLength(3)
      expect(screen.queryByText(/10/)).not.toBeInTheDocument()
    })

    it("tell cosigns apart from testimony", () => {
      file(
        said("Alex"),
        cosign("Blake", "endorse", "Me too, because of my shop."),
        cosign("Casey", "endorse"),
        said("Drew", "oppose")
      )
      const overview = renderPage(heard)
      expect(tabOf("testimony")).toHaveTextContent(
        "tabs.testimony2common:bill.cosign_count:2"
      )
      expect(
        screen.getByText("billPage:stance.countWithCosigns")
      ).toBeInTheDocument()
      // Only the cosigned position's count says so.
      expect(screen.getAllByText("stance.plusCosigns")).toHaveLength(1)
      // The Overview's letters are people's own.
      expect(screen.getAllByTestId("card").map(c => c.textContent)).toEqual([
        "Alex",
        "Drew"
      ])
      overview.unmount()

      renderPage(heard, "testimony")
      expect(
        screen.getByRole("heading", { name: "billPage:testimony.cosignsTitle" })
      ).toBeInTheDocument()
      expect(
        screen.getByText(/billPage:testimony.cosignsIntro:2/)
      ).toHaveTextContent("billPage:testimony.cosignsNoted:1")
      // The note is listed after the testimony; the other cosign has none.
      expect(screen.getAllByTestId("card").map(c => c.textContent)).toEqual([
        "Alex",
        "Drew",
        "Blake"
      ])
    })

    it("say so where there is more testimony than the page loads", () => {
      file(
        ...["Alex", "Blake", "Casey", "Drew"].map(who => said(who)),
        said("Ellis")
      )
      const full = renderPage(heard, "testimony")
      expect(mockTestimony).toHaveLength(mockMostLoaded)
      expect(screen.getByText("billPage:testimony.cap")).toBeInTheDocument()
      full.unmount()

      file(said("Alex"))
      renderPage(heard, "testimony")
      expect(
        screen.queryByText("billPage:testimony.cap")
      ).not.toBeInTheDocument()
    })

    it("claim nothing while the testimony loads or where it can't be", () => {
      for (const [is, words] of [
        ["loading", "billPage:testimony.loading"],
        ["failed", "billPage:testimony.loadError"]
      ] as const) {
        mockTestimonyIs = is
        const page = renderPage(heard)
        expect(screen.getByText(words)).toBeInTheDocument()
        expect(tabOf("testimony")).toHaveTextContent(/^tabs\.testimony$/)
        expect(
          screen.queryByText("billPage:stance.noneCurrent")
        ).not.toBeInTheDocument()
        page.unmount()
      }
    })
  })

  it("counts the hearing in the bill history where the record names only another session's hearing", () => {
    mockOtherSessionHearings = true
    renderPage(heard, "hearing")
    // The Hearings section lists the notice from the history, and the tab
    // counts it.
    expect(screen.getByText("billPage:hearing.fromHistory")).toBeInTheDocument()
    expect(tabOf("hearing")).toHaveTextContent("tabs.hearing1")
  })

  it("links to the research brief where the brief is on", () => {
    renderPage(heard)
    expect(
      screen.queryByRole("link", { name: "bill.brief_link" })
    ).not.toBeInTheDocument()

    mockFlags.legislatorBrief = true
    renderPage(heard)
    expect(
      screen.getByRole("link", { name: "bill.brief_link" })
    ).toHaveAttribute("href", "/brief/194/H78")
  })

  describe("on a phone, where jump links are on", () => {
    beforeEach(() => {
      mockFlags.billPageJumpLinks = true
      mockPhone = true
    })

    it("lays every section down one page, with links that jump to each", () => {
      const { container } = renderPage(heard)
      const nav = screen.getByRole("navigation", { name: "tabs.jumpAriaLabel" })
      const links = within(nav).getAllByRole("link")
      expect(links.map(a => a.getAttribute("href"))).toEqual([
        "#section-overview",
        "#section-testimony",
        "#section-hearing",
        "#section-history",
        "#section-text"
      ])
      // Every section is open, so none is marked as the current one, and
      // the last is the bill text alone: the summary leads the Overview.
      for (const a of links) expect(a).not.toHaveAttribute("aria-current")
      expect(links[4]).toHaveTextContent("tabs.billText")
      expect(
        screen.queryByRole("navigation", { name: "tabs.ariaLabel" })
      ).not.toBeInTheDocument()

      expect(
        [...container.querySelectorAll('[id^="section-"]')].map(s => s.id)
      ).toEqual([
        "section-overview",
        "section-testimony",
        "section-hearing",
        "section-history",
        "section-text"
      ])
      // One of each section's own content, all at once.
      expect(screen.getByText("stands.title")).toBeInTheDocument()
      expect(screen.getByText("billPage:testimony.title")).toBeInTheDocument()
      expect(screen.getByText("billPage:hearing.title")).toBeInTheDocument()
      expect(screen.getByText("votes.rollCallsTitle")).toBeInTheDocument()
      expect(screen.getByText(heard.content.DocumentText!)).toBeInTheDocument()
      // The Overview's previews of the sections right below it are left out.
      expect(
        screen.queryByText("billPage:overview.hearingTitle")
      ).not.toBeInTheDocument()
    })

    it("says once that there is no testimony, and has it at a glance where there is some", () => {
      file()
      const none = renderPage(heard)
      expect(
        screen.getByText("billPage:testimony.noneCurrent")
      ).toBeInTheDocument()
      expect(screen.queryByText("billPage:stance.title")).toBeNull()
      expect(screen.queryByText("billPage:stance.noneCurrent")).toBeNull()
      expect(screen.getAllByText("billPage:source.testimony")).toHaveLength(1)
      none.unmount()

      file(said("Alex"))
      renderPage(heard)
      expect(screen.getByText("billPage:stance.title")).toBeInTheDocument()
    })

    it("leads with the summary, once", () => {
      renderPage({ ...heard, summary: "What the bill would do." })
      expect(screen.getAllByText("What the bill would do.")).toHaveLength(1)
      expect(screen.getAllByText("text.summaryTitle")).toHaveLength(1)
      // The last section is then the bill text alone.
      expect(screen.queryByText("text.noSummary")).not.toBeInTheDocument()
    })

    it("opens a long history at its latest actions, with the rest one tap away", () => {
      const history = Array.from({ length: 12 }, (_, i) => ({
        Date: `2025-03-${String(i + 1).padStart(2, "0")}T00:00:00`,
        Branch: "House",
        Action: `Action number ${i + 1}`
      }))
      renderPage({ ...heard, history })
      expect(screen.queryByText("Action number 2")).not.toBeInTheDocument()
      expect(screen.getByText("Action number 3")).toBeInTheDocument()
      expect(screen.getByText("Action number 12")).toBeInTheDocument()

      fireEvent.click(
        screen.getByRole("button", { name: "history.showAll:12" })
      )
      expect(screen.getByText("Action number 1")).toBeInTheDocument()
      expect(
        screen.getByRole("button", { name: "history.showLatest:12" })
      ).toHaveAttribute("aria-expanded", "true")
    })

    it("lands on the section a tab link names", () => {
      const scrolled: string[] = []
      const scrollIntoView = Element.prototype.scrollIntoView
      Element.prototype.scrollIntoView = function (this: Element) {
        scrolled.push(this.id)
      }
      try {
        renderPage(heard, "history")
      } finally {
        Element.prototype.scrollIntoView = scrollIntoView
      }
      expect(scrolled).toContain("section-history")
    })
  })

  it("keeps the tabs on a phone where jump links are off, and on wider screens where they are on", () => {
    mockPhone = true
    const phone = renderPage(heard)
    expect(
      screen.getByRole("navigation", { name: "tabs.ariaLabel" })
    ).toBeInTheDocument()
    phone.unmount()

    mockPhone = false
    mockFlags.billPageJumpLinks = true
    renderPage(heard)
    expect(
      screen.getByRole("navigation", { name: "tabs.ariaLabel" })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("navigation", { name: "tabs.jumpAriaLabel" })
    ).not.toBeInTheDocument()
  })

  it("gives a signed-out reader the sign-in panel, and on a phone its button alone", () => {
    const drawing = 'img[src="/testimony-panel-empty.svg"]'
    const wide = renderPage(heard)
    expect(screen.getByText("panel.signedOut.title")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "logInSignUp" })
    ).toBeInTheDocument()
    expect(wide.container.querySelector(drawing)).toBeInTheDocument()
    wide.unmount()

    // With tabs or as one long page.
    mockPhone = true
    for (const jumpLinks of [false, true]) {
      mockFlags.billPageJumpLinks = jumpLinks
      const phone = renderPage(heard)
      expect(
        screen.getByRole("button", { name: "panel.signedOut.title" })
      ).toBeInTheDocument()
      expect(
        screen.queryByRole("button", { name: "logInSignUp" })
      ).not.toBeInTheDocument()
      expect(phone.container.querySelector(drawing)).not.toBeInTheDocument()
      phone.unmount()
    }
  })

  it("links a committee that sponsors a bill to the committee's page, with no photo", () => {
    const { container } = renderPage(newDraft)
    const sponsor = screen.getAllByRole("link", {
      name: /Joint Committee on Advanced/
    })
    sponsor.forEach(a =>
      expect(a).toHaveAttribute(
        "href",
        "https://malegislature.gov/Committees/Detail/J33"
      )
    )
    expect(container.querySelector(".sponsor-photo")).toBeNull()
  })

  it("names no sponsor on a conference committee's report, and keeps who signed on", () => {
    renderPage({
      ...heard,
      content: {
        ...heard.content,
        PrimarySponsor: { Id: null, Name: "Pond Safety", Type: 2 } as any
      }
    })
    expect(screen.queryByText(/Pond Safety/)).toBeNull()
    expect(screen.queryByText(/billPage:header.sponsor/)).toBeNull()
    expect(
      screen.getByRole("button", { name: "billPage:header.cosponsors:3" })
    ).toBeInTheDocument()
  })

  it("opens the Overview with the summary, where the bill has one", () => {
    const first = renderPage(heard)
    expect(screen.queryByText("text.summaryTitle")).not.toBeInTheDocument()
    first.unmount()

    renderPage({
      ...heard,
      summary: "What the bill would do.",
      topics: [{ category: "Commerce", topic: "Consumer protection" }]
    })
    const panels = screen.getAllByRole("heading", { level: 2 })
    expect(panels[0]).toHaveTextContent("text.summaryTitle")
    expect(screen.getByText("What the bill would do.")).toBeInTheDocument()
    // The topic is the site's tag: the bills on it, in a new tab.
    const topic = screen.getByRole("link", { name: /Consumer protection/ })
    expect(topic).toHaveAttribute("target", "_blank")
    expect(topic.getAttribute("href")).toContain("/bills?")
  })

  describe("the topic tags under the summary", () => {
    // In a committee under an issue (heard), and in one under none
    // (newDraft, with House Ways and Means).
    const tagged = (bill: Bill): Bill => ({
      ...bill,
      summary: "What the bill would do.",
      topics: [{ category: "Commerce", topic: "Consumer protection" }]
    })
    const tag = () =>
      screen.queryByRole("link", { name: /Consumer protection/ })

    it("are shown, as they were, where the issues do not stand in for them", () => {
      // Issue pages alone leave the tags be.
      mockFlags.issuePages = true
      const first = renderPage(tagged(heard))
      expect(tag()).toBeInTheDocument()
      expect(screen.getByText("text.topics")).toBeInTheDocument()
      expect(screen.getByText("source.ai")).toBeInTheDocument()
      first.unmount()

      // And so does the issues flag without issue pages: no issue is named.
      mockFlags.issuePages = false
      mockFlags.issuesEverywhere = true
      renderPage(tagged(heard))
      expect(tag()).toBeInTheDocument()
      expect(screen.getByText("source.ai")).toBeInTheDocument()
    })

    it("are left out where the issues stand in and the page names the bill's issue", () => {
      mockFlags.issuePages = true
      mockFlags.issuesEverywhere = true
      // The reading of the thread is not waited for: the committee is enough.
      mockThreadRead = false
      const first = renderPage(tagged(heard))
      expect(screen.getByTestId("part-of-thread")).toBeInTheDocument()
      expect(tag()).not.toBeInTheDocument()
      expect(screen.queryByText("text.topics")).not.toBeInTheDocument()
      // The summary stays, under its own word that AI wrote it.
      expect(screen.getByText("What the bill would do.")).toBeInTheDocument()
      expect(screen.queryByText(/^source\.ai/)).not.toBeInTheDocument()
      first.unmount()

      // The Summary and text tab leaves them out too.
      renderPage(tagged(heard), "text")
      expect(screen.getByText("What the bill would do.")).toBeInTheDocument()
      expect(tag()).not.toBeInTheDocument()
    })

    it("are left out where the issue comes from the bill's proposal", () => {
      mockFlags.issuePages = true
      mockFlags.issuesEverywhere = true
      mockThread = {
        heard: "H78",
        issueKey: "technology"
      }
      renderPage(tagged(newDraft))
      expect(tag()).not.toBeInTheDocument()
    })

    it("stay on a bill with no issue, once its proposal has been looked for", () => {
      mockFlags.issuePages = true
      mockFlags.issuesEverywhere = true
      // Not while the proposal is still being read: it may bring an issue.
      mockThreadRead = false
      const first = renderPage(tagged(newDraft))
      expect(tag()).not.toBeInTheDocument()
      first.unmount()

      mockThreadRead = true
      renderPage(tagged(newDraft))
      expect(tag()).toHaveAttribute("target", "_blank")
      expect(screen.getByText("text.topics")).toBeInTheDocument()
      expect(screen.getByText("source.ai")).toBeInTheDocument()
    })

    it("leave no empty Summary on the Overview where a bill has tags and no summary", () => {
      const tagsOnly = { ...tagged(heard), summary: undefined }
      const first = renderPage(tagsOnly)
      expect(screen.getByText("text.summaryTitle")).toBeInTheDocument()
      expect(tag()).toBeInTheDocument()
      first.unmount()

      mockFlags.issuePages = true
      mockFlags.issuesEverywhere = true
      renderPage(tagsOnly)
      expect(screen.queryByText("text.summaryTitle")).not.toBeInTheDocument()
      expect(tag()).not.toBeInTheDocument()
    })
  })

  it("opens the tab a link to a section of the long page names", () => {
    window.location.hash = "#section-history"
    routerState.push.mockClear()
    renderPage(heard)
    expect(routerState.push).toHaveBeenCalledWith(
      "/bills/194/H78?tab=history",
      undefined,
      { shallow: true, scroll: false }
    )
  })

  it("opens the tab named in the URL", () => {
    renderPage(heard, "text")
    expect(screen.getByRole("link", { name: "tabs.text" })).toHaveAttribute(
      "aria-current",
      "page"
    )
    expect(screen.getByText(heard.content.DocumentText!)).toBeInTheDocument()
    expect(screen.getByText("text.noSummary")).toBeInTheDocument()
  })
})
