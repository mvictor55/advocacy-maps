import "@testing-library/jest-dom"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { forgetAsked, readAsked } from "../auth/signInResume"
import { FollowContext } from "../shared/FollowContext"
import { FollowThread } from "./FollowThread"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key
  })
}))
const push = jest.fn()
jest.mock("next/router", () => ({
  useRouter: () => ({ push, asPath: "/issues/194/proposals/S867" })
}))
// Where the signInResume flag is read from the address.
let mockQuery: Record<string, string> = {}
jest.mock("next/compat/router", () => ({
  useRouter: () => ({ query: mockQuery })
}))
let uid: string | undefined
jest.mock("../auth", () => ({
  useAuth: () => ({ user: uid ? { uid } : null })
}))
/** The topic of the reader's own record, where they have one. */
let mockTopic = "thread-194-S867"
const queries = {
  followsTopic: jest.fn(),
  followThread: jest.fn().mockResolvedValue(undefined),
  unfollowThreads: jest.fn().mockResolvedValue(undefined),
  catchUpThread: jest.fn()
}
jest.mock("../shared/FollowingQueries", () => ({
  threadTopicName: () => "thread-194-S867",
  threadTopicOf: async () => mockTopic,
  followsTopic: (...args: unknown[]) => queries.followsTopic(...args),
  followThread: (...args: unknown[]) => queries.followThread(...args),
  unfollowThreads: (...args: unknown[]) => queries.unfollowThreads(...args),
  catchUpThread: (...args: unknown[]) => queries.catchUpThread(...args)
}))

const thread = {
  court: 194,
  billId: "S867",
  title: "An Act relative to primary care for you",
  own: ["S867"],
  billIds: ["S867", "S3116", "S3141"]
}

function Page({ ended }: { ended?: boolean }) {
  const [followStatus, setFollowStatus] = useState({})
  return (
    <FollowContext.Provider value={{ followStatus, setFollowStatus }}>
      <FollowThread thread={thread} ended={ended} />
    </FollowContext.Provider>
  )
}

beforeEach(() => {
  uid = undefined
  mockQuery = {}
  mockTopic = "thread-194-S867"
  forgetAsked()
  push.mockClear()
  Object.values(queries).forEach(q => q.mockClear())
  queries.followsTopic.mockResolvedValue(false)
  queries.catchUpThread.mockResolvedValue([])
})

describe("FollowThread", () => {
  it("sends a visitor who isn't signed in to sign in, and follows nothing", async () => {
    render(<Page />)
    await userEvent.click(
      screen.getByRole("button", { name: "thread.follow.follow" })
    )
    expect(queries.followThread).not.toHaveBeenCalled()
    expect(push).toHaveBeenCalledWith(
      "/login?redirect=%2Fissues%2F194%2Fproposals%2FS867"
    )
  })

  it("with signInResume on, sends them to a log-in page that can name the proposal", async () => {
    mockQuery = { signInResume: "enabled" }
    render(<Page />)
    await userEvent.click(
      screen.getByRole("button", { name: "thread.follow.follow" })
    )
    expect(queries.followThread).not.toHaveBeenCalled()
    expect(push).toHaveBeenCalledWith(
      "/login?redirect=%2Fissues%2F194%2Fproposals%2FS867&action=follow"
    )
    expect(readAsked()).toEqual({
      action: "follow",
      target: "thread-194-S867",
      name: "Primary care for you",
      path: "/issues/194/proposals/S867"
    })
  })

  it("follows the thread with every bill number it has, and says it is followed", async () => {
    uid = "u1"
    render(<Page />)
    const button = screen.getByRole("button", { name: "thread.follow.follow" })
    await waitFor(() => expect(button).toBeEnabled())
    await userEvent.click(button)
    expect(queries.followThread).toHaveBeenCalledWith("u1", thread)
    expect(
      await screen.findByRole("button", { name: "thread.follow.following" })
    ).toHaveAttribute("aria-pressed", "true")
  })

  it("says nothing of a bill that joined the proposal", async () => {
    uid = "u1"
    queries.followsTopic.mockResolvedValue(true)
    queries.catchUpThread.mockResolvedValue(["S867"])
    render(<Page />)
    await waitFor(() => expect(queries.catchUpThread).toHaveBeenCalled())
    expect(screen.queryByRole("status")).toBeNull()
  })

  it("tells a follower which bill numbers the thread moved to while they were away", async () => {
    uid = "u1"
    queries.followsTopic.mockResolvedValue(true)
    queries.catchUpThread.mockResolvedValue(["S3141"])
    render(<Page />)
    expect(
      await screen.findByText(
        'thread.follow.gained {"count":1,"bills":"S.3141"}'
      )
    ).toHaveAttribute("role", "status")
    expect(queries.catchUpThread).toHaveBeenCalledWith(
      "u1",
      thread,
      "thread-194-S867"
    )
  })

  it("is not offered once the thread has ended with its session", async () => {
    render(<Page ended />)
    expect(screen.queryByRole("button")).not.toBeInTheDocument()

    // Nor to a signed-in reader who was not following it.
    uid = "u1"
    render(<Page ended />)
    await waitFor(() => expect(queries.followsTopic).toHaveBeenCalled())
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })

  it("is left for a follower to unfollow by, once the thread has ended", async () => {
    uid = "u1"
    queries.followsTopic.mockResolvedValue(true)
    render(<Page ended />)
    await userEvent.click(
      await screen.findByRole("button", { name: "thread.follow.following" })
    )
    expect(queries.unfollowThreads).toHaveBeenCalledWith("u1", thread)
    // It no longer says what following brings: there is nothing more to send.
    expect(screen.queryByText(/thread\.follow\.note/)).not.toBeInTheDocument()
  })

  it("goes by the record of someone who followed it before it had one address", async () => {
    uid = "u1"
    mockTopic = "thread-194-5162-H12"
    queries.followsTopic.mockImplementation(
      async (_uid: string, topic: string) => topic === mockTopic
    )
    render(<Page />)
    await userEvent.click(
      await screen.findByRole("button", { name: "thread.follow.following" })
    )
    expect(queries.unfollowThreads).toHaveBeenCalledWith("u1", thread)
  })

  it("unfollows on a second press", async () => {
    uid = "u1"
    queries.followsTopic.mockResolvedValue(true)
    render(<Page />)
    await userEvent.click(
      await screen.findByRole("button", { name: "thread.follow.following" })
    )
    expect(queries.unfollowThreads).toHaveBeenCalledWith("u1", thread)
  })
})
