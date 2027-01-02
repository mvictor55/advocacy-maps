import "@testing-library/jest-dom"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { forgetAsked, readAsked } from "components/auth/signInResume"
import type { ProposalNow } from "components/issues/proposalNow"
import { FollowContext } from "components/shared/FollowContext"
import { FollowChoices } from "./FollowChoices"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key
  })
}))
const push = jest.fn()
jest.mock("next/router", () => ({
  useRouter: () => ({ push, asPath: "/bills/194/H341" })
}))
jest.mock("next/compat/router", () => ({
  useRouter: () => ({ query: { signInResume: "enabled" } })
}))
let uid: string | undefined
jest.mock("components/auth", () => ({
  useAuth: () => ({ user: uid ? { uid } : null })
}))
jest.mock("components/issues/histories", () => ({}))
let mockGroups: unknown[] = []
jest.mock("components/shared/useFollowedGroups", () => ({
  ...jest.requireActual("components/shared/useFollowedGroups"),
  useFollowedGroups: () => mockGroups
}))

/** What the reader follows, by topic, and the bills the proposal added. */
let mockMine: Set<string>
const mockWhole = "thread-194-H341"
const mockBill = "bill-194-H341"
jest.mock("components/shared/FollowingQueries", () => ({
  billTopicName: () => mockBill,
  threadTopicName: () => mockWhole,
  threadTopicOf: async () => mockWhole,
  catchUpThread: async () => [],
  followsTopic: async (_uid: string, topic: string) => mockMine.has(topic),
  followsBill: async () => mockMine.has(mockBill),
  followBill: async () => void mockMine.add(mockBill),
  unfollowBill: async () => void mockMine.delete(mockBill),
  followThread: async () => {
    mockMine.add(mockWhole)
    if (!mockMine.has(mockBill)) mockMine.add(mockBill).add("added")
  },
  followSubIssue: async () => undefined,
  unfollowSubIssue: async () => undefined,
  unfollowThreads: async () => {
    mockMine.delete(mockWhole)
    if (mockMine.delete("added")) mockMine.delete(mockBill)
  }
}))

const proposal = (numbers = ["H341", "S238"]): ProposalNow => ({
  court: 194,
  id: "H341",
  title: "An Act extending horse racing",
  own: ["H341", "S238"],
  numbers,
  bills: [],
  now: { id: "H341" } as ProposalNow["now"],
  last: "",
  moved: false,
  sameText: false,
  toPlace: [{ id: "H341", title: "An Act extending horse racing" }]
})

function Page({
  read = proposal(),
  joins = false
}: {
  read?: ProposalNow | null
  joins?: boolean
}) {
  const [followStatus, setFollowStatus] = useState({})
  return (
    <FollowContext.Provider value={{ followStatus, setFollowStatus }}>
      <FollowChoices
        bill={{ court: 194, id: "H341" }}
        proposal={read ?? undefined}
        joins={joins}
      />
    </FollowContext.Provider>
  )
}

const whole = () => screen.getByRole("button", { name: /[pP]roposal/ })
const alone = () => screen.getByRole("button", { name: /follow\.\w*[bB]ill$/ })
const follows = (one: () => HTMLElement, yes: boolean) =>
  waitFor(() => {
    expect(one()).toBeEnabled()
    expect(one()).toHaveAttribute("aria-pressed", String(yes))
  })

beforeEach(() => {
  uid = "u1"
  mockMine = new Set()
  mockGroups = []
  push.mockClear()
  forgetAsked()
})

describe("what to follow on a bill's page", () => {
  it("offers the proposal's sub-issues once it is followed, and not before", async () => {
    render(<Page />)
    await follows(whole, false)
    expect(screen.queryByText(/offer\.also/)).toBeNull()
    await userEvent.click(whole())
    expect(
      await screen.findByText('offer.also {"name":"Horse racing"}')
    ).toBeInTheDocument()
    await userEvent.click(whole())
    await waitFor(() => expect(screen.queryByText(/offer\.also/)).toBeNull())
  })

  it("doesn't offer them to someone who followed the proposal before", async () => {
    mockMine.add(mockWhole)
    render(<Page />)
    await follows(whole, true)
    expect(screen.queryByText(/offer\.also/)).toBeNull()
  })

  it("offers both to a visitor, and sends them to sign in for the one pressed", async () => {
    uid = undefined
    render(<Page />)
    for (const [button, target] of [
      [whole(), mockWhole],
      [alone(), mockBill]
    ] as const) {
      await userEvent.click(button)
      expect(push).toHaveBeenLastCalledWith(
        "/login?redirect=%2Fbills%2F194%2FH341&action=follow"
      )
      expect(readAsked()).toMatchObject({ action: "follow", target })
    }
    expect(mockMine.size).toBe(0)
  })

  it("can't be pressed until the proposal is read", () => {
    render(<Page read={null} />)
    expect(whole()).toBeDisabled()
    expect(alone()).toBeDisabled()
  })

  it("shows neither, then the proposal, then neither again", async () => {
    render(<Page />)
    await follows(whole, false)
    await follows(alone, false)
    await userEvent.click(whole())
    await follows(whole, true)
    // The bill is followed with it, and not by itself.
    await follows(alone, false)
    expect(mockMine).toContain(mockBill)
    await userEvent.click(whole())
    await follows(whole, false)
    await follows(alone, false)
    expect(mockMine.size).toBe(0)
  })

  it("shows someone who follows the bill alone, and keeps that for them", async () => {
    mockMine.add(mockBill)
    render(<Page />)
    await follows(alone, true)
    await follows(whole, false)
    await userEvent.click(whole())
    await follows(whole, true)
    await userEvent.click(whole())
    await follows(alone, true)
  })

  it("changes from the proposal to just the bill", async () => {
    mockMine.add(mockWhole).add(mockBill).add("added")
    render(<Page />)
    await follows(whole, true)
    await userEvent.click(alone())
    await follows(alone, true)
    await follows(whole, false)
    expect([...mockMine]).toEqual([mockBill])
  })

  it("says what the proposal covers, and of later bills only where that is so", () => {
    const { rerender } = render(<Page />)
    expect(
      screen.getByText('follow.covers {"bills":"H.341 and S.238"}')
    ).toBeInTheDocument()
    rerender(<Page joins />)
    expect(
      screen.getByText('follow.coversLater {"bills":"H.341 and S.238"}')
    ).toBeInTheDocument()
    rerender(
      <Page read={proposal(["H1", "H2", "H3", "H4", "H5", "H6", "H7", "H8"])} />
    )
    expect(screen.getByText(/follow\.covers/)).toHaveTextContent(
      /H\.5, and follow\.others/
    )
  })

  it("says so where the bill is followed through a sub-issue", async () => {
    mockMine.add(mockBill)
    mockGroups = [
      {
        type: "subIssue",
        billIds: ["H341"],
        added: ["H341"],
        subIssueLookup: { court: 194, name: "Horse racing" }
      }
    ]
    render(<Page />)
    expect(
      await screen.findByText(/follow\.throughSubIssue .*Horse racing/)
    ).toBeInTheDocument()
  })
})
