import "@testing-library/jest-dom"
import { act, fireEvent, render, screen } from "@testing-library/react"
import { CosignModal, CosignTarget } from "./CosignModal"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key
  })
}))

let mockUser: { uid: string; emailVerified: boolean } | null = null
jest.mock("components/auth", () => ({ useAuth: () => ({ user: mockUser }) }))

/** A stand-in for the edit hook: the reader's draft and publication on the
 * bill, and the calls the modal makes on them. */
type Edit = {
  loading: boolean
  draftLoading: boolean
  error?: Error
  draft?: Record<string, unknown>
  publication?: Record<string, unknown>
  saveDraft: { execute: jest.Mock; loading: boolean; error?: Error }
  publishTestimony: { execute: jest.Mock; loading: boolean; error?: Error }
  discardDraft: { execute: jest.Mock }
}
let mockEdit: Edit
const mockUseEdit = jest.fn((...scope: unknown[]) => mockEdit)
jest.mock("components/db", () => ({
  maxTestimonyLength: 10_000,
  useEditTestimony: (...scope: unknown[]) => mockUseEdit(...scope)
}))

/** The box that follows the proposal has its own tests
 * (components/publish/FollowOnTestify.test.tsx). */
const mockFollow = jest.fn(async () => undefined)
const mockUseFollow = jest.fn()
let mockShows: string | undefined
jest.mock("components/publish/useFollowOnTestify", () => ({
  useFollowOnTestify: (...asked: unknown[]) => {
    mockUseFollow(...asked)
    return {
      shows: mockShows,
      what: "proposal",
      checked: true,
      setChecked: jest.fn(),
      follow: mockFollow
    }
  }
}))

/** The email of the note has its own tests
 * (components/testimonyEmails/testimonyEmails.test.tsx). */
const mockApprove = jest.fn(async () => undefined)
const mockEmailed = jest.fn()
jest.mock("components/testimonyEmails", () => ({
  useTestimonyEmails: (emailed: unknown) => {
    mockEmailed(emailed)
    return { approve: mockApprove }
  },
  EmailReview: ({ kinds }: { kinds: string[] }) => (
    <div data-testid="emails">{kinds.join()}</div>
  )
}))

const target: CosignTarget = {
  id: "t-rosa",
  authorUid: "rosa",
  name: "Rosa Quill",
  position: "oppose",
  version: 3,
  court: 194,
  billId: "H1234"
}

const newEdit = (over: Partial<Edit> = {}): Edit => ({
  loading: false,
  draftLoading: false,
  saveDraft: { execute: jest.fn(async () => {}), loading: false },
  publishTestimony: { execute: jest.fn(async () => {}), loading: false },
  discardDraft: { execute: jest.fn(async () => {}) },
  ...over
})

const onHide = jest.fn()
const onPosted = jest.fn()
const modal = (note = false) => (
  <CosignModal
    target={target}
    note={note}
    onHide={onHide}
    onPosted={onPosted}
  />
)
const note = () => screen.getByLabelText(/cosign.modal.noteLabel/)
const submit = () => screen.getByRole("button", { name: "cosign.modal.submit" })

beforeEach(() => {
  mockUser = { uid: "reader", emailVerified: true }
  mockEdit = newEdit()
  mockUseEdit.mockClear()
  onHide.mockClear()
  onPosted.mockClear()
  mockFollow.mockClear()
  mockApprove.mockClear()
  mockEmailed.mockClear()
  mockUseFollow.mockClear()
  mockShows = undefined
})

describe("CosignModal", () => {
  it("shows nothing to a signed-out visitor", () => {
    mockUser = null
    const { container } = render(modal())
    expect(container).toBeEmptyDOMElement()
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("asks an unverified reader to verify their email first", () => {
    mockUser = { uid: "reader", emailVerified: false }
    render(modal())
    expect(screen.getByRole("alert")).toHaveTextContent(
      "cosign.modal.errors.unverified"
    )
    expect(mockUseEdit).not.toHaveBeenCalled()
  })

  it("says whose testimony is being cosigned and its position", () => {
    render(modal())
    expect(mockUseEdit).toHaveBeenCalledWith("reader", 194, "H1234")
    expect(
      screen.getByText(
        'cosign.modal.whose {"name":"Rosa Quill","bill":"H.1234"}'
      )
    ).toBeInTheDocument()
    expect(screen.getByText("cosign.modal.position.oppose")).toBeInTheDocument()
    expect(screen.getByText("cosign.modal.rule")).toBeInTheDocument()
    expect(submit()).toBeEnabled()
  })

  it("files a cosign with a note through the draft and publish calls", async () => {
    const { rerender } = render(modal())
    fireEvent.change(note(), { target: { value: "I agree with this." } })
    fireEvent.click(submit())

    const { saveDraft, publishTestimony } = mockEdit
    expect(saveDraft.execute).toHaveBeenCalledWith({
      position: "oppose",
      content: "I agree with this.",
      cosignOfId: "t-rosa",
      cosignOfAuthorUid: "rosa",
      // The version they have in front of them.
      cosignOfVersion: 3,
      editReason: undefined
    })
    expect(publishTestimony.execute).not.toHaveBeenCalled()

    // The edit hook now holds the draft that was written.
    mockEdit = {
      ...mockEdit,
      draft: {
        position: "oppose",
        content: "I agree with this.",
        cosignOfId: "t-rosa",
        cosignOfAuthorUid: "rosa",
        cosignOfVersion: 3
      }
    }
    await act(async () => rerender(modal()))

    expect(publishTestimony.execute).toHaveBeenCalledTimes(1)
    expect(onPosted).toHaveBeenCalledTimes(1)
    expect(screen.getByRole("status")).toHaveTextContent(
      'cosign.modal.posted {"name":"Rosa Quill"}'
    )
    fireEvent.click(screen.getByRole("button", { name: "cosign.modal.done" }))
    expect(onHide).toHaveBeenCalledTimes(1)
    expect(mockEdit.discardDraft.execute).not.toHaveBeenCalled()
  })

  it("offers to follow the proposal, and does once the cosign is filed", async () => {
    mockShows = "box"
    const { rerender } = render(modal())
    expect(mockUseFollow).toHaveBeenLastCalledWith(
      { court: 194, id: "H1234" },
      { editing: false }
    )
    expect(
      screen.getByRole("checkbox", { name: "followOnTestify.proposal.box" })
    ).toBeChecked()
    fireEvent.click(submit())
    expect(mockFollow).not.toHaveBeenCalled()

    mockEdit = {
      ...mockEdit,
      draft: {
        position: "oppose",
        content: "",
        cosignOfId: "t-rosa",
        cosignOfAuthorUid: "rosa",
        cosignOfVersion: 3
      }
    }
    await act(async () => rerender(modal()))
    expect(mockFollow).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole("checkbox")).toBeNull()

    mockShows = "followed"
    rerender(modal())
    expect(
      screen.getByText("followOnTestify.proposal.followed")
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "followOnTestify.stop" })
    ).toHaveAttribute("href", "/edit-profile/following")
  })

  it("asks for no follow where a cosign can't be filed or was filed before", () => {
    mockEdit = newEdit({ publication: { id: "t-mine", content: "My own" } })
    render(modal()).unmount()
    expect(mockUseFollow).toHaveBeenLastCalledWith(undefined, { editing: true })
    mockEdit = newEdit({
      publication: { id: "t-mine", content: "", cosignOfId: "t-rosa" }
    })
    render(modal(true))
    expect(mockUseFollow).toHaveBeenLastCalledWith(
      { court: 194, id: "H1234" },
      { editing: true }
    )
  })

  it("offers to email the note to the co-signer's own legislators alone", async () => {
    const { rerender } = render(modal())
    fireEvent.change(note(), { target: { value: "I agree." } })
    expect(screen.getByTestId("emails")).toHaveTextContent(/^legislators$/)
    expect(mockEmailed).toHaveBeenLastCalledWith({
      court: 194,
      billId: "H1234",
      position: "oppose",
      content: "I agree.",
      cosigns: { id: "t-rosa", authorUid: "rosa" },
      publication: undefined
    })
    fireEvent.click(submit())
    expect(mockApprove).not.toHaveBeenCalled()
    mockEdit = newEdit({
      draft: {
        cosignOfId: "t-rosa",
        cosignOfAuthorUid: "rosa",
        cosignOfVersion: 3,
        position: "oppose",
        content: "I agree."
      }
    })
    await act(async () => rerender(modal()))
    expect(mockEdit.publishTestimony.execute).toHaveBeenCalledTimes(1)
    expect(mockApprove).toHaveBeenCalledTimes(1)
  })

  it("files a cosign with no note as empty content", () => {
    render(modal())
    fireEvent.change(note(), { target: { value: "   " } })
    fireEvent.click(submit())
    expect(mockEdit.saveDraft.execute).toHaveBeenCalledWith(
      expect.objectContaining({ content: "", cosignOfId: "t-rosa" })
    )
  })

  it("warns that cosigning replaces a draft of the reader's own", () => {
    mockEdit = newEdit({
      draft: { position: "endorse", content: "My unfinished testimony" }
    })
    render(modal())
    expect(screen.getByText("cosign.modal.replacesDraft")).toBeInTheDocument()
  })

  it("tells a reader who already testified on the bill, and offers no form", () => {
    mockEdit = newEdit({ publication: { id: "t-mine", content: "My own" } })
    render(modal())
    expect(screen.getByRole("alert")).toHaveTextContent(
      "cosign.modal.errors.alreadyTestified"
    )
    expect(screen.queryByLabelText(/cosign.modal.noteLabel/)).toBeNull()
    expect(
      screen.queryByRole("button", { name: "cosign.modal.submit" })
    ).toBeNull()
  })

  it("tells a reader who already cosigned other testimony on the bill", () => {
    mockEdit = newEdit({
      publication: { id: "t-mine", content: "", cosignOfId: "t-other" }
    })
    render(modal())
    expect(screen.getByRole("alert")).toHaveTextContent(
      "cosign.modal.errors.alreadyCosigned"
    )
  })

  it("says so when the testimony was removed before the cosign was filed", () => {
    const gone = Object.assign(new Error("gone"), {
      details: { refusal: "cosignParentGone" }
    })
    mockEdit = newEdit({
      error: gone,
      publishTestimony: { execute: jest.fn(), loading: false, error: gone }
    })
    render(modal())
    expect(screen.getByRole("alert")).toHaveTextContent(
      "cosign.modal.errors.parentGone"
    )
  })

  it("asks for another look where the author edited it meanwhile", () => {
    const edited = Object.assign(new Error("edited"), {
      details: { refusal: "cosignParentEdited" }
    })
    mockEdit = newEdit({
      error: edited,
      publishTestimony: { execute: jest.fn(), loading: false, error: edited }
    })
    render(modal())
    expect(screen.getByRole("alert")).toHaveTextContent(
      "cosign.modal.errors.parentEdited"
    )
  })

  it("words the server's one-input refusal and any other failure", () => {
    const once = Object.assign(new Error("once"), {
      details: { refusal: "oneInputPerTarget" }
    })
    mockEdit = newEdit({
      error: once,
      publishTestimony: { execute: jest.fn(), loading: false, error: once }
    })
    const { unmount } = render(modal())
    expect(screen.getByRole("alert")).toHaveTextContent(
      "cosign.modal.errors.alreadyTestified"
    )
    unmount()

    const other = new Error("network")
    mockEdit = newEdit({
      error: other,
      saveDraft: { execute: jest.fn(), loading: false, error: other }
    })
    render(modal())
    expect(screen.getByRole("alert")).toHaveTextContent(
      "cosign.modal.errors.generic"
    )
  })

  it("clears away a cosign that was started and never filed", () => {
    mockEdit = newEdit({
      draft: { position: "oppose", content: "", cosignOfId: "t-rosa" }
    })
    render(modal())
    fireEvent.click(screen.getByRole("button", { name: "cosign.modal.cancel" }))
    expect(mockEdit.discardDraft.execute).toHaveBeenCalledTimes(1)
    expect(onHide).toHaveBeenCalledTimes(1)
  })

  describe("editing a cosign the reader already filed", () => {
    const filed = () =>
      newEdit({
        draft: {
          position: "endorse",
          content: "I agree.",
          cosignOfId: "t-rosa",
          cosignOfAuthorUid: "rosa",
          publishedVersion: 1
        },
        publication: {
          id: "t-mine",
          position: "endorse",
          content: "I agree.",
          cosignOfId: "t-rosa",
          cosignOfAuthorUid: "rosa",
          cosignOfVersion: 2
        }
      })
    const save = () => screen.getByRole("button", { name: "cosign.modal.save" })

    it("starts from the note, and saves only once it changed with a reason", () => {
      mockEdit = filed()
      render(modal(true))
      expect(note()).toHaveValue("I agree.")
      expect(screen.queryByText("cosign.modal.rule")).toBeNull()
      expect(save()).toBeDisabled()

      fireEvent.change(note(), { target: { value: "I agree, strongly." } })
      expect(save()).toBeDisabled()
      fireEvent.change(screen.getByLabelText("cosign.modal.reasonLabel"), {
        target: { value: "Said more" }
      })
      expect(save()).toBeEnabled()
    })

    it("changes the note alone: the same testimony, the position it was filed with", () => {
      mockEdit = filed()
      render(modal(true))
      fireEvent.change(note(), { target: { value: "I agree, strongly." } })
      fireEvent.change(screen.getByLabelText("cosign.modal.reasonLabel"), {
        target: { value: "Said more" }
      })
      fireEvent.click(save())
      // The cosign keeps "endorse" though what it cosigns now says "oppose".
      expect(mockEdit.saveDraft.execute).toHaveBeenCalledWith({
        position: "endorse",
        content: "I agree, strongly.",
        cosignOfId: "t-rosa",
        cosignOfAuthorUid: "rosa",
        // Nor does it sign the version the author has published since.
        cosignOfVersion: 2,
        editReason: "Said more"
      })
    })

    it("signs the testimony again as it now reads, with the position it has now", () => {
      mockEdit = filed()
      render(modal())
      expect(screen.getByText("cosign.modal.again.title")).toBeInTheDocument()
      expect(screen.getByText("cosign.modal.again.rule")).toBeInTheDocument()
      expect(
        screen.getByText("cosign.modal.position.oppose")
      ).toBeInTheDocument()
      // The reason is written for them: there is nothing to explain.
      expect(screen.queryByLabelText("cosign.modal.reasonLabel")).toBeNull()
      expect(note()).toHaveValue("I agree.")
      fireEvent.click(submit())
      expect(mockEdit.saveDraft.execute).toHaveBeenCalledWith({
        position: "oppose",
        content: "I agree.",
        cosignOfId: "t-rosa",
        cosignOfAuthorUid: "rosa",
        cosignOfVersion: 3,
        editReason: 'cosign.modal.again.reason {"version":3}'
      })
    })

    it("only edits the note where theirs is of this version", () => {
      const now = filed()
      mockEdit = {
        ...now,
        publication: { ...now.publication, cosignOfVersion: 3 }
      }
      render(modal())
      expect(screen.getByText("cosign.modal.editTitle")).toBeInTheDocument()
    })
  })
})
