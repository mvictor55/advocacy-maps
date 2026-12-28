import "@testing-library/jest-dom"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import {
  forgetAsked,
  readAsked,
  rememberAsked
} from "components/auth/signInResume"
import type { Testimony } from "components/db"
import { FollowContext } from "components/shared/FollowContext"
import { PolicyActions } from "./PolicyActions"

const mockGetBallotQuestion = jest.fn()
const mockFollowsTopic = jest.fn()
const mockFollowBill = jest.fn()
const mockUnfollowBill = jest.fn()
const mockFollowBallotQuestion = jest.fn()
const mockUnfollowBallotQuestion = jest.fn()

jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))

jest.mock("components/featureFlags", () => ({
  useFlags: () => ({
    notifications: true
  })
}))

let uid: string | undefined = "user-1"
jest.mock("components/auth", () => ({
  useAuth: () => ({
    user: uid ? { uid, emailVerified: true } : null
  })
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

jest.mock("components/db/api", () => ({
  dbService: () => ({
    getBallotQuestion: mockGetBallotQuestion
  })
}))

const ballotQuestionDetails = {
  bill: {
    id: "H123",
    court: 194
  },
  ballotQuestion: {
    id: "25-14",
    title: "Should we do the thing?",
    description: null
  },
  revision: {
    ballotQuestionId: "25-14"
  }
}
let mockDetails: Record<string, unknown> = ballotQuestionDetails
jest.mock("./testimonyDetailSlice", () => ({
  useCurrentTestimonyDetails: () => mockDetails
}))

jest.mock("components/shared/FollowingQueries", () => ({
  ballotQuestionTopicName: jest.fn(
    (court: number, id: string) => `ballot-question-${court}-${id}`
  ),
  billTopicName: jest.fn((court: number, id: string) => `bill-${court}-${id}`),
  followBallotQuestion: (...args: unknown[]) =>
    mockFollowBallotQuestion(...args),
  followBill: (...args: unknown[]) => mockFollowBill(...args),
  followsTopic: (...args: unknown[]) => mockFollowsTopic(...args),
  unfollowBallotQuestion: (...args: unknown[]) =>
    mockUnfollowBallotQuestion(...args),
  unfollowBill: (...args: unknown[]) => mockUnfollowBill(...args)
}))

jest.mock("components/publish", () => ({
  formUrl: (
    billId: string,
    court: number,
    page: string,
    ballotQuestionId?: string
  ) =>
    `/submit-testimony?billId=${billId}&court=${court}&page=${page}${
      ballotQuestionId ? `&ballotQuestionId=${ballotQuestionId}` : ""
    }`
}))

describe("PolicyActions", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    uid = "user-1"
    mockQuery = {}
    forgetAsked()
    mockDetails = ballotQuestionDetails
    push.mockClear()
    mockFollowsTopic.mockResolvedValue(false)
    mockFollowBill.mockResolvedValue(undefined)
    mockUnfollowBill.mockResolvedValue(undefined)
    mockFollowBallotQuestion.mockResolvedValue(undefined)
    mockUnfollowBallotQuestion.mockResolvedValue(undefined)
    mockGetBallotQuestion.mockResolvedValue({
      ballotStatus: "expectedOnBallot"
    })
  })

  it("uses ballot-question follow behavior for ballot-question testimony", async () => {
    render(
      <FollowContext.Provider
        value={{ followStatus: {}, setFollowStatus: jest.fn() }}
      >
        <PolicyActions
          isReporting={false}
          setReporting={jest.fn()}
          isUser={false}
        />
      </FollowContext.Provider>
    )

    await waitFor(() => {
      expect(mockFollowsTopic).toHaveBeenCalledWith(
        "user-1",
        "ballot-question-194-25-14"
      )
    })

    expect(
      screen.getByText("Follow Ballot Question 25-14: Should we do the thing?")
    ).toBeInTheDocument()

    fireEvent.click(
      screen.getByText("Follow Ballot Question 25-14: Should we do the thing?")
    )

    await waitFor(() => {
      expect(mockFollowBallotQuestion).toHaveBeenCalledWith("user-1", {
        court: 194,
        id: "25-14"
      })
    })
    expect(mockFollowBill).not.toHaveBeenCalled()
  })

  it("sends a logged-out visitor to login instead of following", async () => {
    uid = undefined

    render(
      <FollowContext.Provider
        value={{ followStatus: {}, setFollowStatus: jest.fn() }}
      >
        <PolicyActions
          isReporting={false}
          setReporting={jest.fn()}
          isUser={false}
        />
      </FollowContext.Provider>
    )

    fireEvent.click(
      screen.getByText("Follow Ballot Question 25-14: Should we do the thing?")
    )

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith(
        "/login?redirect=%2Ftestimony%2Fabc%2F1"
      )
    })

    expect(mockFollowBallotQuestion).not.toHaveBeenCalled()
    expect(mockFollowBill).not.toHaveBeenCalled()
  })

  describe("with signInResume on", () => {
    const asked = {
      action: "follow" as const,
      target: "ballot-question-194-25-14",
      name: "Ballot Question 25-14: Should we do the thing?",
      path: "/testimony/abc/1"
    }
    const page = () =>
      render(
        <FollowContext.Provider
          value={{ followStatus: {}, setFollowStatus: jest.fn() }}
        >
          <PolicyActions
            isReporting={false}
            setReporting={jest.fn()}
            isUser={false}
          />
        </FollowContext.Provider>
      )

    beforeEach(() => {
      mockQuery = { signInResume: "enabled" }
    })

    it("sends a logged-out visitor to a log-in page that knows what they pressed", () => {
      uid = undefined
      page()
      fireEvent.click(
        screen.getByText(
          "Follow Ballot Question 25-14: Should we do the thing?"
        )
      )
      expect(push).toHaveBeenCalledWith(
        "/login?redirect=%2Ftestimony%2Fabc%2F1&action=follow"
      )
      expect(readAsked()).toEqual(asked)
      expect(mockFollowBallotQuestion).not.toHaveBeenCalled()
    })

    it("follows for them once they are back and signed in", async () => {
      rememberAsked(asked)
      page()
      await waitFor(() =>
        expect(mockFollowBallotQuestion).toHaveBeenCalledWith("user-1", {
          court: 194,
          id: "25-14"
        })
      )
      expect(mockFollowBallotQuestion).toHaveBeenCalledTimes(1)
      expect(readAsked()).toBeUndefined()
    })

    it("leaves a follow they already had alone", async () => {
      rememberAsked(asked)
      mockFollowsTopic.mockResolvedValue(true)
      page()
      await waitFor(() => expect(readAsked()).toBeUndefined())
      expect(mockFollowBallotQuestion).not.toHaveBeenCalled()
    })
  })

  describe("on bill testimony", () => {
    const actions = (
      props: Partial<Parameters<typeof PolicyActions>[0]>,
      revision: Record<string, unknown> = {}
    ) => {
      mockDetails = {
        bill: { id: "S1447", court: 194 },
        ballotQuestion: null,
        conference: null,
        revision
      }
      render(
        <FollowContext.Provider
          value={{ followStatus: {}, setFollowStatus: jest.fn() }}
        >
          <PolicyActions
            isReporting={false}
            setReporting={jest.fn()}
            {...props}
          />
        </FollowContext.Provider>
      )
    }
    const own = (fields: Record<string, unknown> = {}) =>
      ({ id: "t-mine", ...fields } as unknown as Testimony)

    it("offers a reader with none on the bill to add theirs", () => {
      actions({ own: null })
      expect(screen.getByText("Add Testimony for S.1447")).toBeInTheDocument()
    })

    it("offers a reader with their own on the bill to edit it", () => {
      actions({ own: own() })
      expect(screen.getByText("Edit Testimony for S.1447")).toBeInTheDocument()
    })

    it("leads a cosigner to their cosign, not to the testimony form", () => {
      actions({ own: own({ cosignOfId: "t-rosa" }) })
      expect(
        screen.getByText("policyActions.yourCosign").closest("a")
      ).toHaveAttribute("href", "/testimony/t-mine")
      expect(screen.queryByText(/Testimony for/)).not.toBeInTheDocument()
    })

    it("offers no testimony form on the reader's own cosign", () => {
      actions(
        { isUser: true, own: own({ cosignOfId: "t-rosa" }) },
        {
          cosignOfId: "t-rosa"
        }
      )
      expect(screen.queryByText(/Testimony for/)).not.toBeInTheDocument()
      expect(
        screen.queryByText("policyActions.yourCosign")
      ).not.toBeInTheDocument()
    })
  })

  describe("on conference testimony", () => {
    const onConference = (status: string) => {
      mockDetails = {
        bill: { id: "S2619", court: 194 },
        ballotQuestion: null,
        conference: {
          id: "data-privacy",
          court: 194,
          name: "Data Privacy",
          title: "An Act establishing the Massachusetts data privacy act",
          status
        },
        revision: { conferenceId: "data-privacy" }
      }
      render(
        <FollowContext.Provider
          value={{ followStatus: {}, setFollowStatus: jest.fn() }}
        >
          <PolicyActions isReporting={false} setReporting={jest.fn()} isUser />
        </FollowContext.Provider>
      )
    }

    it("sends an edit to the conference page while it is appointed", () => {
      onConference("appointed")
      expect(
        screen.getByText("Edit Your Input for Data Privacy").closest("a")
      ).toHaveAttribute("href", "/conferences/194/data-privacy")
    })

    it("offers no edit once the conference has reported", () => {
      onConference("reportFiled")
      expect(screen.getByText("Report Testimony")).toBeInTheDocument()
      expect(screen.queryByText(/Input for/)).not.toBeInTheDocument()
    })
  })
})
