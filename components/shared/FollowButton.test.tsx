import "@testing-library/jest-dom"
import { act, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { forgetAsked, readAsked, rememberAsked } from "../auth/signInResume"
import { BaseFollowButton } from "./FollowButton"
import { FollowContext } from "./FollowContext"
import { followsTopic } from "./FollowingQueries"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))

const push = jest.fn()
jest.mock("next/router", () => ({
  useRouter: () => ({ push, asPath: "/testimony/abc/1" })
}))
// Where the signInResume flag is read from the address.
let mockQuery: Record<string, string> = {}
jest.mock("next/compat/router", () => ({
  useRouter: () => ({ query: mockQuery })
}))

// Keeps the logged-in case off the real Firestore
jest.mock("./FollowingQueries", () => ({
  followsTopic: jest.fn().mockResolvedValue(false)
}))

let uid: string | undefined
jest.mock("../auth", () => ({
  useAuth: () => ({ user: uid ? { uid } : null })
}))

describe("BaseFollowButton", () => {
  beforeEach(() => {
    push.mockClear()
    uid = undefined
    mockQuery = {}
    forgetAsked()
    jest.mocked(followsTopic).mockResolvedValue(false)
  })

  it("sends a logged-out visitor to login instead of following", async () => {
    const followAction = jest.fn()
    render(
      <BaseFollowButton
        topicName="bill-194-H1"
        followAction={followAction}
        unfollowAction={jest.fn()}
      />
    )

    await userEvent.click(screen.getByRole("button"))

    expect(followAction).not.toHaveBeenCalled()
    expect(push).toHaveBeenCalledWith("/login?redirect=%2Ftestimony%2Fabc%2F1")
  })

  it("follows when a logged-in user clicks the button", async () => {
    uid = "user-1"
    const followAction = jest.fn().mockResolvedValue(undefined)
    render(
      <BaseFollowButton
        topicName="bill-194-H1"
        followAction={followAction}
        unfollowAction={jest.fn()}
      />
    )

    await userEvent.click(screen.getByRole("button"))

    expect(followAction).toHaveBeenCalled()
    expect(push).not.toHaveBeenCalled()
  })

  describe("with signInResume on", () => {
    const asked = {
      action: "follow" as const,
      target: "bill-194-H1",
      name: "Bill H.1",
      path: "/testimony/abc/1"
    }

    /** The button on a page that keeps who follows what, as the site does. */
    function Page({
      topicName = "bill-194-H1",
      followAction
    }: {
      topicName?: string
      followAction: () => Promise<void>
    }) {
      const [followStatus, setFollowStatus] = useState({})
      return (
        <FollowContext.Provider value={{ followStatus, setFollowStatus }}>
          <BaseFollowButton
            topicName={topicName}
            followAction={followAction}
            unfollowAction={jest.fn()}
            displayName="Bill H.1"
          />
        </FollowContext.Provider>
      )
    }

    beforeEach(() => {
      mockQuery = { signInResume: "enabled" }
    })

    it("sends a logged-out visitor to a log-in page that knows what they pressed", async () => {
      const followAction = jest.fn()
      render(<Page followAction={followAction} />)

      await userEvent.click(screen.getByRole("button"))

      expect(followAction).not.toHaveBeenCalled()
      expect(push).toHaveBeenCalledWith(
        "/login?redirect=%2Ftestimony%2Fabc%2F1&action=follow"
      )
      expect(readAsked()).toEqual(asked)
    })

    it("follows for them once they are back and signed in, and shows it", async () => {
      rememberAsked(asked)
      uid = "user-1"
      const followAction = jest.fn().mockResolvedValue(undefined)
      render(<Page followAction={followAction} />)

      await waitFor(() =>
        expect(screen.getByRole("button")).toHaveAttribute(
          "aria-pressed",
          "true"
        )
      )
      expect(followAction).toHaveBeenCalledTimes(1)
      // Answered: coming back to the page later does not follow again.
      expect(readAsked()).toBeUndefined()
    })

    it("leaves a follow they already had alone", async () => {
      rememberAsked(asked)
      uid = "user-1"
      jest.mocked(followsTopic).mockResolvedValue(true)
      const followAction = jest.fn().mockResolvedValue(undefined)
      render(<Page followAction={followAction} />)

      await waitFor(() =>
        expect(screen.getByRole("button")).toHaveAttribute(
          "aria-pressed",
          "true"
        )
      )
      expect(followAction).not.toHaveBeenCalled()
      expect(readAsked()).toBeUndefined()
    })

    it("follows only what was pressed", async () => {
      rememberAsked(asked)
      uid = "user-1"
      const followAction = jest.fn().mockResolvedValue(undefined)
      render(<Page topicName="bill-194-H2" followAction={followAction} />)

      await waitFor(() => expect(followsTopic).toHaveBeenCalled())
      await act(async () => {})
      expect(followAction).not.toHaveBeenCalled()
      expect(readAsked()).toEqual(asked)
    })

    it("follows nothing while they are still signed out", async () => {
      rememberAsked(asked)
      const followAction = jest.fn()
      render(<Page followAction={followAction} />)
      expect(followAction).not.toHaveBeenCalled()
      expect(readAsked()).toEqual(asked)
    })
  })

  it("follows nothing by itself while signInResume is off", async () => {
    rememberAsked({
      action: "follow",
      target: "bill-194-H1",
      path: "/testimony/abc/1"
    })
    uid = "user-1"
    const followAction = jest.fn().mockResolvedValue(undefined)
    render(
      <BaseFollowButton
        topicName="bill-194-H1"
        followAction={followAction}
        unfollowAction={jest.fn()}
      />
    )
    await waitFor(() => expect(followsTopic).toHaveBeenCalled())
    await act(async () => {})
    expect(followAction).not.toHaveBeenCalled()
  })
})
