import "@testing-library/jest-dom"
import { act, fireEvent, render, screen } from "@testing-library/react"
import testimony from "../../public/locales/en/testimony.json"
import { FollowOnTestify } from "./FollowOnTestify"
import { useFollowOnTestify } from "./useFollowOnTestify"

/** The wording a reader sees. */
jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) =>
      key
        .split(".")
        .reduce(
          (at: any, part) => at?.[part],
          jest.requireActual("../../public/locales/en/testimony.json")
        ) ?? key
  })
}))
const words = testimony.followOnTestify

let mockUid: string | undefined
jest.mock("components/auth", () => ({
  useAuth: () => ({ user: mockUid ? { uid: mockUid } : null })
}))
let mockFlags: Record<string, boolean>
jest.mock("components/featureFlags", () => ({ useFlags: () => mockFlags }))
jest.mock("components/db", () => ({
  getBill: jest.fn(async (court: number, id: string) => ({ court, id }))
}))

/** The hearing the bill was heard at; none for a bill of no proposal. */
let mockThread: { eventId: number; issueKey: string } | null
jest.mock("components/issues/PartOfThread", () => ({
  readThread: jest.fn(async () => mockThread)
}))
let mockStage: string
jest.mock("components/issues/proposalNow", () => ({
  readProposalNow: jest.fn(async () => ({
    court: 194,
    hearingId: 501,
    id: "H78",
    billId: "S2619",
    title: "An Act on roofs",
    numbers: ["H78", "H4746", "S2619"],
    stage: mockStage
  })),
  threadRefOf: jest.requireActual("components/issues/proposalNow").threadRefOf
}))
let mockOver: boolean
jest.mock("components/issues/session", () => ({
  sessionOver: () => mockOver
}))

let mockFollows: boolean
const mockCalls = {
  followBill: jest.fn(async (..._: unknown[]) => undefined),
  followThread: jest.fn(async (..._: unknown[]) => undefined),
  followsBill: jest.fn(async (..._: unknown[]) => mockFollows),
  followsThread: jest.fn(async (..._: unknown[]) => mockFollows)
}
jest.mock("components/shared/FollowingQueries", () => ({
  billTopicName: (court: number, id: string) => `bill-${court}-${id}`,
  threadTopicName: () => "thread-194-501-H78",
  followBill: (...a: unknown[]) => mockCalls.followBill(...a),
  followThread: (...a: unknown[]) => mockCalls.followThread(...a),
  followsBill: (...a: unknown[]) => mockCalls.followsBill(...a),
  followsThread: (...a: unknown[]) => mockCalls.followsThread(...a)
}))

/** The last step: what it says, and the button that publishes. */
function LastStep({ editing = false }: { editing?: boolean }) {
  const state = useFollowOnTestify({ court: 194, id: "H4746" }, { editing })
  return (
    <>
      <FollowOnTestify state={state} />
      <button onClick={() => void state.follow()}>Publish</button>
    </>
  )
}
const open = async (editing = false) => {
  const page = await act(async () => render(<LastStep editing={editing} />))
  return page
}
const publish = () =>
  act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Publish" }))
  })
const followedNothing = () => {
  expect(mockCalls.followThread).not.toHaveBeenCalled()
  expect(mockCalls.followBill).not.toHaveBeenCalled()
}

beforeEach(() => {
  jest.clearAllMocks()
  mockUid = "ana"
  mockFlags = { followOnTestify: true, notifications: true, issuePages: true }
  mockThread = { eventId: 501, issueKey: "housing" }
  mockStage = "advanced"
  mockOver = false
  mockFollows = false
})

describe("the box that follows the proposal", () => {
  it("is ticked, and follows the whole proposal once the testimony is published", async () => {
    await open()
    expect(
      screen.getByRole("checkbox", {
        name: "Follow this proposal, to hear when it moves"
      })
    ).toBeChecked()
    followedNothing()

    await publish()
    expect(mockCalls.followThread).toHaveBeenCalledWith("ana", {
      court: 194,
      issueId: "housing",
      hearingId: 501,
      billId: "H78",
      title: "An Act on roofs",
      billIds: ["H78", "H4746", "S2619"]
    })
    expect(mockCalls.followBill).not.toHaveBeenCalled()
    // Says so, and how to stop.
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveTextContent(
      words.proposal.followed
    )
    expect(screen.getByRole("link", { name: words.stop })).toHaveAttribute(
      "href",
      "/edit-profile/following"
    )
  })

  it("follows nothing for someone who unticks it", async () => {
    await open()
    fireEvent.click(screen.getByRole("checkbox"))
    await publish()
    followedNothing()
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it.each([
    ["belongs to no proposal", () => (mockThread = null)],
    [
      "is on a site without proposal pages",
      () => (mockFlags = { ...mockFlags, issuePages: false })
    ]
  ])("follows a bill on its own where it %s", async (_, set) => {
    set()
    await open()
    expect(screen.getByRole("checkbox", { name: words.bill.box })).toBeChecked()
    await publish()
    expect(mockCalls.followBill).toHaveBeenCalledWith("ana", {
      court: 194,
      id: "H4746"
    })
    expect(mockCalls.followThread).not.toHaveBeenCalled()
    expect(screen.getByRole("status")).toHaveTextContent(words.bill.followed)
  })

  it("tells someone who follows it already, in its place", async () => {
    mockFollows = true
    await open()
    expect(mockCalls.followsThread).toHaveBeenCalledWith(
      "ana",
      expect.objectContaining({ billId: "H78" }),
      "S2619"
    )
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument()
    expect(screen.getByText(/You follow this proposal/)).toBeInTheDocument()
    await publish()
    followedNothing()
  })

  it("offers nothing on an edit, so that someone who stopped stays that way", async () => {
    const { container } = await open(true)
    expect(container).toHaveTextContent(/^Publish$/)
    await publish()
    followedNothing()
  })

  it("says so where the follow could not be made", async () => {
    mockCalls.followThread.mockRejectedValueOnce(new Error("offline"))
    await open()
    await publish()
    expect(screen.getByRole("status")).toHaveTextContent(words.proposal.failed)
  })

  it.each([
    ["the switch is off", () => (mockFlags.followOnTestify = false)],
    ["following is off", () => (mockFlags.notifications = false)],
    ["nobody is signed in", () => (mockUid = undefined)],
    ["the session is over", () => (mockOver = true)],
    ["the proposal is law", () => (mockStage = "law")]
  ])("is not there where %s", async (_, set) => {
    set()
    const { container } = await open()
    expect(container).toHaveTextContent(/^Publish$/)
    await publish()
    followedNothing()
  })

  it("makes no follower of someone who published before it had shown", async () => {
    const { readThread } = jest.requireMock("components/issues/PartOfThread")
    let read: (thread: typeof mockThread) => void = () => undefined
    readThread.mockReturnValueOnce(new Promise(r => (read = r)))
    await open()
    await publish()
    await act(async () => read(mockThread))
    followedNothing()
  })
})
