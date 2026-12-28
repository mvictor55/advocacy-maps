import "@testing-library/jest-dom"
import { act, fireEvent, render, screen } from "@testing-library/react"
import {
  forgetAsked,
  readAsked,
  rememberAsked
} from "components/auth/signInResume"
import type { Testimony } from "components/db"
import { CosignActions } from "./CosignActions"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key
  })
}))

let mockQuery: Record<string, string> = {}
const mockPush = jest.fn()
jest.mock("next/compat/router", () => ({
  useRouter: () => ({
    query: mockQuery,
    push: mockPush,
    asPath: "/bills/194/H1234?tab=testimony"
  })
}))

let mockAuth: { user?: { uid: string } | null; claims?: { role: string } } = {}
jest.mock("components/auth", () => ({ useAuth: () => mockAuth }))
jest.mock("components/auth/redux", () => ({
  authStepChanged: (step: string) => ({ type: "auth/step", payload: step })
}))

const mockDispatch = jest.fn()
jest.mock("components/hooks", () => ({ useAppDispatch: () => mockDispatch }))

let mockPublish: Record<string, unknown> = {}
jest.mock("components/publish/hooks/usePublishState", () => ({
  usePublishState: () => mockPublish
}))
jest.mock("components/publish/redux", () => ({
  testimonyChangedElsewhere: () => ({ type: "publish/changedElsewhere" })
}))

let mockParent: Record<string, unknown> = {}
jest.mock("./loadCosignParent", () => ({
  loadCosignParent: jest.fn(async () => mockParent)
}))

// The modal is tested on its own; here it shows what it was opened for.
jest.mock("./CosignModal", () => ({
  CosignModal: ({
    target,
    note,
    onPosted
  }: {
    target: { id: string; name?: string; version: number; position: string }
    note?: boolean
    onPosted?: () => void
  }) => (
    <div role="dialog">
      {`modal for ${target.id}`}
      {note
        ? " to edit the note"
        : ` to sign version ${target.version}: ${target.position}`}
      <button onClick={onPosted}>{"file it"}</button>
    </div>
  )
}))

const theirs = {
  id: "t-rosa",
  billId: "H1234",
  court: 194,
  authorUid: "rosa",
  authorDisplayName: "Rosa Quill",
  fullName: "Rosa Quill",
  authorRole: "user",
  position: "endorse",
  content: "This bill would help families like mine.",
  version: 1
} as unknown as Testimony

const on = () => (mockQuery = { billCosigns: "enabled" })
const cosignButton = () =>
  screen.queryByRole("button", { name: /^cosign.buttonLabel/ })

beforeEach(() => {
  mockQuery = {}
  mockAuth = { user: { uid: "reader" } }
  mockPublish = {}
  mockParent = { fullName: "Rosa Quill", version: 1, position: "endorse" }
  mockDispatch.mockClear()
  mockPush.mockClear()
  forgetAsked()
})

describe("the Cosign button", () => {
  it("is not offered while the flag is off", () => {
    render(<CosignActions testimony={theirs} isOwn={false} />)
    expect(cosignButton()).toBeNull()
  })

  it("is offered on someone else's testimony once the flag is on", () => {
    on()
    render(<CosignActions testimony={theirs} isOwn={false} />)
    expect(cosignButton()).toHaveAccessibleName(
      'cosign.buttonLabel {"name":"Rosa Quill"}'
    )
  })

  it("is not offered on the reader's own testimony", () => {
    on()
    mockAuth = { user: { uid: "rosa" } }
    render(<CosignActions testimony={theirs} isOwn />)
    expect(cosignButton()).toBeNull()
  })

  it("is not offered on a legislator's testimony", () => {
    on()
    render(
      <CosignActions
        testimony={{ ...theirs, authorRole: "legislator" }}
        isOwn={false}
      />
    )
    expect(cosignButton()).toBeNull()
  })

  it("is not offered on a cosign", () => {
    on()
    render(
      <CosignActions
        testimony={{ ...theirs, cosignOfId: "t-1", cosignOfAuthorUid: "ana" }}
        isOwn={false}
      />
    )
    expect(cosignButton()).toBeNull()
  })

  it("is not offered on ballot question or conference testimony", () => {
    on()
    const { rerender } = render(
      <CosignActions
        testimony={{ ...theirs, ballotQuestionId: "25-14" }}
        isOwn={false}
      />
    )
    expect(cosignButton()).toBeNull()
    rerender(
      <CosignActions
        testimony={{ ...theirs, conferenceId: "c-1" }}
        isOwn={false}
      />
    )
    expect(cosignButton()).toBeNull()
  })

  it("is not offered to an account that cannot publish yet", () => {
    on()
    mockAuth = { user: { uid: "reader" }, claims: { role: "pendingUpgrade" } }
    render(<CosignActions testimony={theirs} isOwn={false} />)
    expect(cosignButton()).toBeNull()
  })

  it("is not offered once the reader has testified on the bill", () => {
    on()
    mockPublish = {
      bill: { id: "H1234", court: 194 },
      publication: { id: "t-mine" }
    }
    render(<CosignActions testimony={theirs} isOwn={false} />)
    expect(cosignButton()).toBeNull()
  })

  it("says so where the reader has already cosigned this testimony", () => {
    on()
    mockPublish = {
      bill: { id: "H1234", court: 194 },
      publication: { id: "t-mine", cosignOfId: "t-rosa" }
    }
    render(<CosignActions testimony={theirs} isOwn={false} />)
    expect(cosignButton()).toBeNull()
    expect(screen.getByText("cosign.yours")).toBeInTheDocument()
  })

  it("goes by the reader's testimony where the page looked it up", () => {
    on()
    const own = { id: "t-mine", cosignOfId: "t-rosa" } as Testimony
    const { rerender } = render(
      <CosignActions testimony={theirs} isOwn={false} own={own} />
    )
    expect(cosignButton()).toBeNull()
    expect(screen.getByText("cosign.yours")).toBeInTheDocument()
    // They wrote their own, so there is nothing to offer.
    rerender(
      <CosignActions
        testimony={theirs}
        isOwn={false}
        own={{ id: "t-mine" } as Testimony}
      />
    )
    expect(cosignButton()).toBeNull()
    expect(screen.queryByText("cosign.yours")).toBeNull()
    // They have none.
    rerender(<CosignActions testimony={theirs} isOwn={false} own={null} />)
    expect(cosignButton()).toBeInTheDocument()
  })

  it("says nothing of cosigning on a draft", () => {
    on()
    mockPublish = {
      bill: { id: "H1234", court: 194 },
      publication: { id: "t-mine" }
    }
    const { container } = render(
      <CosignActions testimony={{ ...theirs, id: undefined! }} isOwn />
    )
    expect(container).toHaveTextContent(/^$/)
  })

  it("offers the new version to a reader who cosigned an earlier one", () => {
    on()
    mockPublish = {
      bill: { id: "H1234", court: 194 },
      publication: {
        id: "t-mine",
        cosignOfId: "t-rosa",
        cosignOfVersion: 1
      }
    }
    const edited = { ...theirs, version: 2 }
    const { rerender } = render(
      <CosignActions testimony={edited} isOwn={false} />
    )
    expect(screen.getByText("cosign.yoursEdited")).toBeInTheDocument()
    expect(cosignButton()).toBeNull()

    // Theirs does not count once the author has changed sides.
    rerender(
      <CosignActions
        testimony={{ ...edited, position: "oppose", cosignsFromVersion: 2 }}
        isOwn={false}
      />
    )
    expect(screen.getByText("cosign.yoursEarlier")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "cosign.again" }))
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "modal for t-rosa to sign version 2: oppose"
    )

    fireEvent.click(screen.getByText("file it"))
    expect(screen.getByText("cosign.yours")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "cosign.again" })).toBeNull()
  })

  it("sends a signed-out visitor to sign in", () => {
    on()
    mockAuth = { user: null }
    render(<CosignActions testimony={theirs} isOwn={false} />)
    fireEvent.click(cosignButton()!)
    expect(mockDispatch).toHaveBeenCalledWith({
      type: "auth/step",
      payload: "start"
    })
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("opens the cosign form for a signed-in reader, then marks it cosigned", () => {
    on()
    render(<CosignActions testimony={theirs} isOwn={false} />)
    fireEvent.click(cosignButton()!)
    expect(screen.getByRole("dialog")).toHaveTextContent("modal for t-rosa")

    fireEvent.click(screen.getByText("file it"))
    expect(mockDispatch).toHaveBeenCalledWith({
      type: "publish/changedElsewhere"
    })
    expect(screen.getByText("cosign.yours")).toBeInTheDocument()
    expect(cosignButton()).toBeNull()
    // The confirmation stays up until the reader closes it.
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })
})

describe("the Cosign button with signInResume on", () => {
  const asked = {
    action: "cosign" as const,
    target: "t-rosa",
    name: "Rosa Quill",
    path: "/bills/194/H1234?tab=testimony"
  }
  const both = () =>
    (mockQuery = { billCosigns: "enabled", signInResume: "enabled" })

  it("sends a signed-out visitor to a log-in page that knows what they pressed", () => {
    both()
    mockAuth = { user: null }
    render(<CosignActions testimony={theirs} isOwn={false} />)
    fireEvent.click(cosignButton()!)
    expect(mockPush).toHaveBeenCalledWith(
      "/login?redirect=%2Fbills%2F194%2FH1234%3Ftab%3Dtestimony&action=cosign"
    )
    expect(readAsked()).toEqual(asked)
    expect(mockDispatch).not.toHaveBeenCalled()
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("opens the cosign form once they are back and signed in, and files nothing", () => {
    both()
    rememberAsked(asked)
    render(<CosignActions testimony={theirs} isOwn={false} />)
    expect(screen.getByRole("dialog")).toHaveTextContent("modal for t-rosa")
    // Only their own press on the form files it.
    expect(mockDispatch).not.toHaveBeenCalled()
    expect(screen.queryByText("cosign.yours")).toBeNull()
    // Answered: the form does not open again on a later visit.
    expect(readAsked()).toBeUndefined()
  })

  it("opens only the form for the testimony they pressed Cosign on", () => {
    both()
    rememberAsked(asked)
    render(
      <CosignActions testimony={{ ...theirs, id: "t-other" }} isOwn={false} />
    )
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(readAsked()).toEqual(asked)
  })

  it("opens nothing while they are signed out, or the flag is off", () => {
    both()
    rememberAsked(asked)
    mockAuth = { user: null }
    const { unmount } = render(
      <CosignActions testimony={theirs} isOwn={false} />
    )
    expect(screen.queryByRole("dialog")).toBeNull()
    unmount()

    on()
    mockAuth = { user: { uid: "reader" } }
    render(<CosignActions testimony={theirs} isOwn={false} />)
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(readAsked()).toEqual(asked)
  })
})

describe("the cosign tally", () => {
  it("shows nothing on testimony no one has cosigned", () => {
    render(<CosignActions testimony={theirs} isOwn={false} />)
    expect(screen.queryByTestId("cosign-tally")).toBeNull()
  })

  it("counts the cosigns, whatever the flag", () => {
    render(
      <CosignActions testimony={{ ...theirs, cosignCount: 3 }} isOwn={false} />
    )
    expect(screen.getByTestId("cosign-tally")).toHaveTextContent(
      'cosign.tally {"count":3}'
    )
    expect(screen.getByTestId("cosign-tally")).not.toHaveTextContent(
      "cosign.tallyFrom"
    )
  })

  it("adds the districts when the tally has them", () => {
    render(
      <CosignActions
        testimony={{
          ...theirs,
          cosignCount: 12,
          cosignSenateDistrictCount: 5,
          cosignHouseDistrictCount: 1
        }}
        isOwn={false}
      />
    )
    const tally = screen.getByTestId("cosign-tally")
    expect(tally).toHaveTextContent('cosign.tally {"count":12}')
    expect(tally).toHaveTextContent('cosign.tallySenate {\\"count\\":5}')
    expect(tally).toHaveTextContent('cosign.tallyHouse {\\"count\\":1}')
  })
})

describe("the tally of testimony whose author changed sides", () => {
  it("counts the earlier cosigns by what they signed, linked to that version", () => {
    render(
      <CosignActions
        testimony={{
          ...theirs,
          position: "oppose",
          version: 3,
          cosignCount: 0,
          cosignsFromVersion: 3,
          earlierCosigns: [{ position: "endorse", version: 2, count: 300 }]
        }}
        isOwn={false}
      />
    )
    expect(screen.queryByTestId("cosign-tally")).toBeNull()
    expect(
      screen.getByRole("link", {
        name: 'cosign.tallyEarlier.endorse {"count":300}'
      })
    ).toHaveAttribute("href", "/testimony/t-rosa/2")
  })
})

describe("the reader's own cosign", () => {
  const mine = {
    ...theirs,
    id: "t-mine",
    authorUid: "reader",
    content: "I agree.",
    cosignOfId: "t-rosa",
    cosignOfAuthorUid: "rosa"
  } as Testimony

  it("offers to edit its note, which opens the form for what it cosigns", async () => {
    render(<CosignActions testimony={mine} isOwn />)
    // The name of whose testimony it cosigns is read once.
    await act(async () => {})
    fireEvent.click(screen.getByRole("button", { name: "cosign.editNote" }))
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "modal for t-rosa to edit the note"
    )
    expect(screen.queryByRole("button", { name: "cosign.again" })).toBeNull()
  })

  it("offers to sign the version there is now, once it was edited", async () => {
    mockParent = { fullName: "Rosa Quill", version: 4, position: "oppose" }
    render(<CosignActions testimony={{ ...mine, cosignOfVersion: 2 }} isOwn />)
    fireEvent.click(await screen.findByRole("button", { name: "cosign.again" }))
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "modal for t-rosa to sign version 4: oppose"
    )
  })

  it("offers nothing on someone else's cosign", () => {
    on()
    render(<CosignActions testimony={mine} isOwn={false} />)
    expect(screen.queryByRole("button")).toBeNull()
  })
})
