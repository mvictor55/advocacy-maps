import "@testing-library/jest-dom"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { MANY_SUBJECTS, subIssuesOf } from "../../functions/src/shared"
import { FollowContext } from "../shared/FollowContext"
import { FollowThread } from "./FollowThread"
import type { ProposalPart } from "./loadProposal"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key
  })
}))
const push = jest.fn()
jest.mock("next/router", () => ({
  useRouter: () => ({ push, asPath: "/issues/194/proposals/H341" })
}))
jest.mock("next/compat/router", () => ({ useRouter: () => ({ query: {} }) }))
let uid: string | undefined
jest.mock("../auth", () => ({
  useAuth: () => ({ user: uid ? { uid } : null })
}))
jest.mock("../getStarted/parts", () => ({
  loadParts: async () => [
    { id: 4702, name: "", billIds: [], numbers: ["H341", "S238"] }
  ]
}))
/** The topics the reader follows. */
let mockMine: Set<string>
const mockFollowed = jest.fn()
jest.mock("../shared/FollowingQueries", () => ({
  threadTopicName: () => "thread",
  threadTopicOf: async () => "thread",
  followsTopic: async (_uid: string, topic: string) => mockMine.has(topic),
  followThread: async () => undefined,
  unfollowThreads: async () => undefined,
  catchUpThread: async () => [],
  followSubIssue: async (...args: unknown[]) => mockFollowed(...args),
  unfollowSubIssue: async () => undefined
}))

const [first, second] = subIssuesOf("economy").filter(({ apart }) => !apart)
const part = ({ id, name }: typeof first): ProposalPart => ({
  issue: "economy",
  id,
  name,
  checked: false
})

function Page({ parts }: { parts: ProposalPart[] }) {
  const [followStatus, setFollowStatus] = useState({})
  return (
    <FollowContext.Provider value={{ followStatus, setFollowStatus }}>
      <FollowThread
        thread={{
          court: 194,
          billId: "H341",
          title: "An Act on racing",
          own: ["H341"],
          billIds: ["H341"]
        }}
        subIssues={parts}
      />
    </FollowContext.Provider>
  )
}
const press = async () => {
  const button = screen.getByRole("button", { name: "thread.follow.follow" })
  await waitFor(() => expect(button).toBeEnabled())
  await userEvent.click(button)
}
const offers = () => screen.queryAllByRole("button", { name: /^offer\.label/ })

beforeEach(() => {
  uid = "u1"
  mockMine = new Set()
  mockFollowed.mockClear()
})

describe("the sub-issues offered after following a proposal", () => {
  it("come only once the proposal is followed, each of them", async () => {
    render(<Page parts={[part(first), part(second)]} />)
    expect(offers()).toHaveLength(0)
    await press()
    await waitFor(() => expect(offers()).toHaveLength(2))
    expect(
      screen.getByText(`offer.also ${JSON.stringify({ name: first.name })}`)
    ).toBeInTheDocument()
  })

  it("leave out one the reader follows", async () => {
    mockMine.add(`sub-issue-194-${first.id}`)
    render(<Page parts={[part(first), part(second)]} />)
    await press()
    await waitFor(() => expect(offers()).toHaveLength(1))
    expect(offers()[0]).toHaveAccessibleName(
      `offer.label ${JSON.stringify({ name: second.name })}`
    )
  })

  it("are followed with a press, and say so", async () => {
    render(<Page parts={[part(first)]} />)
    await press()
    await userEvent.click(
      await screen.findByRole("button", { name: /^offer\.label/ })
    )
    await waitFor(() =>
      expect(offers()[0]).toHaveAttribute("aria-pressed", "true")
    )
    expect(screen.getByText(/^offer\.done/)).toBeInTheDocument()
    // In plain words: the site's styles hide a label by class out here.
    expect(offers()[0].innerHTML).toBe("offer.following")
    expect(mockFollowed).toHaveBeenCalledWith(
      "u1",
      expect.objectContaining({
        court: 194,
        issueId: "economy",
        subIssueId: first.id
      })
    )
  })

  it("aren't there for a proposal with none, as a budget", async () => {
    render(
      <Page
        parts={[
          { issue: "economy", id: MANY_SUBJECTS, name: null, checked: true }
        ]}
      />
    )
    await press()
    await screen.findByRole("button", { name: "thread.follow.following" })
    expect(screen.queryByRole("status")).toBeNull()
  })

  it("aren't offered to a visitor, who is sent to sign in", async () => {
    uid = undefined
    render(<Page parts={[part(first)]} />)
    await press()
    expect(push).toHaveBeenCalled()
    expect(offers()).toHaveLength(0)
  })
})
