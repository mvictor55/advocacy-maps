import "@testing-library/jest-dom"
import { render, screen, waitFor } from "@testing-library/react"
import FollowSubIssues from "./FollowSubIssues"
import type { TourHearing } from "./hearings"
import { OTHER_PART, subIssuesOf } from "functions/src/shared"
import { readLists } from "functions/src/shared/sortedBills/lists"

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

describe("FollowSubIssues", () => {
  beforeEach(() => {
    followButton.mockClear()
    followHearing.mockClear()
    listIssueHearings.mockResolvedValue({ own: hearings, also: [] })
  })

  it("says so when the parts can't be loaded", async () => {
    listIssueHearings.mockRejectedValue(new Error("offline"))
    render(<FollowSubIssues issue="insurance" court={194} chosen={null} />)
    expect(
      await screen.findByText("follow.subIssuesFailed")
    ).toBeInTheDocument()
  })

  it("offers every part of an issue, the one picked first, and never Other", async () => {
    const under = (part: number) =>
      readLists(194).filter(
        b => b.place?.issue === "housing" && b.place.part === part
      )
    const rent = under(5474)
    const other = under(OTHER_PART)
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
  it("does not offer bills that share a kind and no subject", async () => {
    render(
      <FollowSubIssues issue="public-employees" court={194} chosen={5163} />
    )
    await screen.findAllByRole("listitem")
    expect(followButton.mock.calls.map(([props]) => props.topicName)).toEqual(
      subIssuesOf("public-employees")
        .filter(({ id }) => id !== 5163)
        .map(({ id }) => `sub-issue-194-${id}`)
    )
  })
})
