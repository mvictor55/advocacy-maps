import "@testing-library/jest-dom"
import { render, screen, within } from "@testing-library/react"
import { FollowingTab } from "./FollowingTab"

jest.mock("next-i18next", () => {
  // The same functions every time, as the real one gives: the lists read
  // again when they change.
  const translation = {
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key,
    i18n: { language: "en" }
  }
  return { useTranslation: () => translation }
})
jest.mock("typesense", () => ({ SearchClient: jest.fn() }))
jest.mock("../hearing/hearing", () => ({
  fetchHearingData: jest.fn(),
  fetchTranscriptionData: jest.fn()
}))
jest.mock("../auth", () => ({ useAuth: () => ({ user: { uid: "u1" } }) }))
jest.mock("../firebase", () => ({ firestore: {} }))
jest.mock("components/featureFlags", () => ({
  flags: () => ({ issuePages: true })
}))
jest.mock("components/db/api", () => ({ dbService: jest.fn() }))
jest.mock("components/db/conferences", () => ({ getConference: jest.fn() }))
jest.mock("components/db", () => ({
  useBill: (_court: number, id: string) => ({
    result: { id, court: 194, content: { Title: `Title of ${id}` } }
  })
}))
jest.mock("components/shared/FollowButton", () => ({
  FollowBillButton: () => null,
  FollowBallotQuestionButton: () => null,
  FollowConferenceTopicButton: () => null,
  useFollowTopic: () => ({ following: true, toggle: jest.fn() })
}))
jest.mock("./FollowUserCard", () => ({ FollowUserCard: () => null }))

const bill = (billId: string) => ({
  type: "bill",
  topicName: `bill-194-${billId}`,
  billLookup: { court: 194, billId }
})
/** What the reader follows: a hearing that brought two bills, a proposal that
 * brought one, a sub-issue with none yet, and a bill of their own. */
const FOLLOWED = [
  bill("H1"),
  bill("H2"),
  bill("S3"),
  bill("H4"),
  {
    type: "hearing",
    billIds: ["H1", "H2", "H4"],
    added: ["H1", "H2"],
    hearingLookup: {
      court: 194,
      issueId: "housing",
      hearingId: 5372,
      // The committee's title. Its plain name is "Home insurance".
      name: "Property lines, misc",
      startsAt: Date.UTC(2025, 8, 17, 16)
    }
  },
  {
    type: "subIssue",
    billIds: [],
    added: [],
    subIssueLookup: {
      court: 195,
      issueId: "insurance",
      subIssueId: 5372,
      name: "Home insurance"
    }
  },
  {
    type: "thread",
    billIds: ["S3"],
    added: ["S3"],
    threadLookup: {
      court: 194,
      issueId: "health-costs",
      hearingId: 5162,
      billId: "S3",
      title: "An Act relative to primary care for you"
    }
  }
]
jest.mock("firebase/firestore", () => ({
  collection: () => ({}),
  where: (field: string, _op: string, value: unknown) => ({ field, value }),
  query: (_ref: unknown, ...wheres: { field: string; value: unknown }[]) =>
    wheres.find(w => w.field === "type")?.value,
  onSnapshot: (
    type: string | string[],
    next: (snap: { docs: { data: () => unknown }[] }) => void
  ) => {
    next({
      docs: FOLLOWED.filter(f => [type].flat().includes(f.type)).map(f => ({
        data: () => f
      }))
    })
    return () => undefined
  }
}))

describe("FollowingTab", () => {
  it("lists sub-issues, hearings and proposals, and only the bills followed on their own", () => {
    render(<FollowingTab />)
    const link = (name: string) => screen.getByRole("link", { name })
    // A followed hearing goes by its plain name, not the committee's title.
    expect(
      screen
        .getAllByRole("link", { name: "Home insurance" })
        .map(a => a.getAttribute("href"))
        .sort()
    ).toEqual(["/issues/194/housing/5372", "/issues/195/insurance/5372"])
    expect(screen.queryByText(/misc/)).not.toBeInTheDocument()
    expect(link("Primary care for you")).toHaveAttribute(
      "href",
      "/issues/194/health-costs/5162/S3"
    )
    expect(link("H.4")).toHaveAttribute("href", "/bills/194/H4")
    for (const name of ["H.1", "H.2", "S.3"])
      expect(screen.queryByRole("link", { name })).not.toBeInTheDocument()
    expect(screen.getByText('follow.through {"count":3}')).toBeInTheDocument()
    expect(within(document.body).getAllByText("follow.unfollow")).toHaveLength(
      3
    )
  })
})
