import "@testing-library/jest-dom"
import { render, screen, waitFor } from "@testing-library/react"
import FollowSubIssues, { hearingsToOffer } from "./FollowSubIssues"
import type { TourHearing } from "./hearings"
import { OTHER_PART, sortedBills, subIssuesOf } from "functions/src/shared"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key} ${JSON.stringify(options)}` : key
  })
}))
jest.mock("components/auth", () => ({
  useAuth: () => ({ user: { uid: "user-1" } })
}))
// The site's own follow button, which reads and writes the follow record.
const followButton = jest.fn((props: { topicName: string }) => (
  <button>follow {props.topicName}</button>
))
jest.mock("components/shared/FollowButton", () => ({
  BaseFollowButton: (props: { topicName: string }) => followButton(props)
}))
const followHearing = jest.fn().mockResolvedValue(undefined)
const followSubIssue = jest.fn().mockResolvedValue(undefined)
jest.mock("components/shared/FollowingQueries", () => ({
  followHearing: (...args: unknown[]) => followHearing(...args),
  unfollowHearing: jest.fn(),
  followSubIssue: (...args: unknown[]) => followSubIssue(...args),
  unfollowSubIssue: jest.fn(),
  hearingTopicName: (h: { court: number; hearingId: number }) =>
    `hearing-${h.court}-${h.hearingId}`
}))
const listIssueHearings = jest.fn()
const listHearingsWith = jest.fn(async (): Promise<TourHearing[]> => [])
jest.mock("./hearings", () => ({
  ...jest.requireActual("./hearings"),
  listIssueHearings: (...args: unknown[]) => listIssueHearings(...args),
  listHearingsWith: () => listHearingsWith()
}))

const hearing = (
  id: number,
  label: string,
  billCount: number
): TourHearing => ({
  id,
  court: 194,
  startsAt: 1_750_000_000_000 + id,
  committee: "Joint Committee on Financial Services",
  committeeCode: "J11",
  label,
  billIds: Array.from({ length: billCount }, (_, i) => `H${id}${i}`),
  hasVideo: false
})

const hearings = [
  hearing(1, "Zoning", 3),
  hearing(2, "Late Files", 40),
  hearing(3, "Rent and evictions", 9),
  hearing(4, "Condos and manufactured homes", 5)
]

describe("hearingsToOffer", () => {
  it("offers the hearings named for a subject, the fullest first", () => {
    expect(hearingsToOffer(hearings, null).map(h => h.id)).toEqual([3, 4, 1])
  })

  it("puts the hearing a person picked first", () => {
    expect(hearingsToOffer(hearings, 1).map(h => h.id)).toEqual([1, 3, 4])
  })

  it("offers no more than its limit", () => {
    expect(hearingsToOffer(hearings, null, 2).map(h => h.id)).toEqual([3, 4])
  })
})

describe("FollowSubIssues", () => {
  beforeEach(() => {
    followButton.mockClear()
    followHearing.mockClear()
    listIssueHearings.mockResolvedValue({ own: hearings, also: [] })
  })

  it("offers the parts of the chosen issue, each with the site's follow button", async () => {
    render(<FollowSubIssues issue="insurance" court={194} chosen={1} />)

    const zoning = await screen.findByRole("link", { name: "Zoning" })
    expect(zoning).toHaveAttribute("href", "/issues/194/insurance/1")
    expect(screen.getAllByRole("button").map(b => b.textContent)).toEqual([
      "follow hearing-194-1",
      "follow hearing-194-3",
      "follow hearing-194-4"
    ])
    // "Late Files" names no subject, so it is not offered.
    expect(screen.queryByText("Late Files")).toBeNull()
    expect(
      screen.getByRole("link", { name: /follow\.subIssuesAll/ })
    ).toHaveAttribute("href", "/issues/194/insurance")
  })

  it("goes by a hearing's plain name, and gives the committee's title after it", async () => {
    // 5291's plain name is in functions/src/shared/subIssues.ts.
    listIssueHearings.mockResolvedValue({
      own: [hearing(5291, "Late Files", 2)],
      also: []
    })
    render(<FollowSubIssues issue="insurance" court={194} chosen={null} />)
    expect(
      await screen.findByRole("link", {
        name: "Land use, zoning and permitting"
      })
    ).toBeInTheDocument()
    expect(screen.getByText("Late Files")).toBeInTheDocument()
  })

  it("follows a hearing with the record its own page makes", async () => {
    render(<FollowSubIssues issue="insurance" court={194} chosen={null} />)
    await screen.findByRole("link", { name: "Rent and evictions" })

    const first = followButton.mock.calls[0][0] as unknown as {
      followAction: () => Promise<void>
    }
    await first.followAction()

    expect(followHearing).toHaveBeenCalledWith("user-1", {
      court: 194,
      issueId: "insurance",
      hearingId: 3,
      name: "Rent and evictions",
      startsAt: hearings[2].startsAt,
      billIds: hearings[2].billIds
    })
  })

  it("says so when the parts can't be loaded", async () => {
    listIssueHearings.mockRejectedValue(new Error("offline"))
    render(<FollowSubIssues issue="insurance" court={194} chosen={null} />)
    expect(
      await screen.findByText("follow.subIssuesFailed")
    ).toBeInTheDocument()
  })

  it("shows nothing for an issue with no named hearings", async () => {
    listIssueHearings.mockResolvedValue({
      own: [hearing(2, "Late Files", 4)],
      also: []
    })
    const { container } = render(
      <FollowSubIssues issue="insurance" court={194} chosen={null} />
    )
    await waitFor(() => expect(container).toBeEmptyDOMElement())
  })

  it("offers every part of an issue that goes by sub-issues, and never Other", async () => {
    const sorted = await sortedBills(194, "housing")
    const rent = sorted.filter(b => b.part === 5474)
    const other = sorted.filter(b => b.part === OTHER_PART)
    listIssueHearings.mockResolvedValue({
      own: [
        { ...hearing(9, "Late Files", 0), billIds: [rent[0].id, other[0].id] }
      ],
      also: []
    })
    render(<FollowSubIssues issue="housing" court={194} chosen={5367} />)
    const [chosen] = await screen.findAllByRole("listitem")
    expect(chosen).toHaveTextContent("Zoning and building more homes")
    // The one they picked, then the rest in the issue's own order.
    const names = subIssuesOf("housing").map(s => s.name)
    expect(screen.getAllByRole("link").map(a => a.textContent)).toEqual([
      "Zoning and building more homes",
      ...names.filter(n => n !== "Zoning and building more homes"),
      expect.stringContaining("follow.subIssuesAll")
    ])
    expect(screen.getByText('follow.partBills {"count":1}')).toBeInTheDocument()

    // Following it follows every number sorted there, at once.
    const button = followButton.mock.calls
      .map(([props]) => props as any)
      .find(props => props.topicName === "sub-issue-194-5474")
    await button.followAction()
    const [uid, ref] = followSubIssue.mock.calls[0] as any
    expect(uid).toBe("user-1")
    expect(ref).toMatchObject({
      court: 194,
      issueId: "housing",
      subIssueId: 5474
    })
    expect([...ref.billIds].sort()).toEqual(rent.map(b => b.id).sort())
  })
})
