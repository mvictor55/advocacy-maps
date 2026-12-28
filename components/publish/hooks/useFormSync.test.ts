import { renderHook } from "@testing-library/react"
import { Service, setSyncState } from "../redux"
import { hasMeaningfulDraftContent, useFormSync } from "./useFormSync"

const mockDispatch = jest.fn()
jest.mock("../../hooks", () => ({
  ...jest.requireActual("../../hooks"),
  useAppDispatch: () => mockDispatch
}))

// What the testimony form holds: the reader's own unfinished testimony.
const mockForm = { content: "My own unfinished testimony", position: "endorse" }
jest.mock("./usePublishState", () => ({ usePublishState: () => mockForm }))

describe("hasMeaningfulDraftContent", () => {
  it("treats ballotQuestionId-only form state as empty", () => {
    expect(
      hasMeaningfulDraftContent({
        attachmentId: undefined,
        content: undefined,
        position: undefined,
        recipientMemberCodes: undefined,
        editReason: undefined,
        ballotQuestionId: "25-14"
      })
    ).toBe(false)
  })

  it("treats authored testimony fields as meaningful content", () => {
    expect(
      hasMeaningfulDraftContent({
        attachmentId: undefined,
        content: "Testimony text",
        position: undefined,
        recipientMemberCodes: undefined,
        editReason: undefined,
        ballotQuestionId: "25-14"
      })
    ).toBe(true)

    expect(
      hasMeaningfulDraftContent({
        attachmentId: undefined,
        content: undefined,
        position: "endorse",
        recipientMemberCodes: undefined,
        editReason: undefined,
        ballotQuestionId: "25-14"
      })
    ).toBe(true)
  })
})

describe("useFormSync and a draft changed outside the form", () => {
  const own = { content: mockForm.content, position: mockForm.position }
  const service = (draft: Record<string, unknown>, execute: jest.Mock) =>
    ({
      draft,
      saveDraft: { execute, loading: false },
      loading: false
    } as unknown as Service)

  it("saves the form over a draft of the reader's own testimony", () => {
    const execute = jest.fn()
    const { rerender } = renderHook(({ edit }) => useFormSync(edit), {
      initialProps: { edit: service(own, execute) }
    })
    expect(execute).not.toHaveBeenCalled()

    rerender({ edit: service({ ...own, content: "Changed" }, execute) })
    expect(execute).toHaveBeenCalledTimes(1)
  })

  it("never saves the form over a cosign's draft", () => {
    const execute = jest.fn()
    const { rerender } = renderHook(({ edit }) => useFormSync(edit), {
      initialProps: { edit: service(own, execute) }
    })

    // The reader cosigns from the list: their draft becomes the cosign.
    const cosign = {
      position: "endorse",
      content: "I agree.",
      cosignOfId: "t-rosa",
      cosignOfAuthorUid: "rosa"
    }
    rerender({ edit: service(cosign, execute) })
    expect(execute).not.toHaveBeenCalled()
    // The form has nothing to save, so the bill page's panel can show.
    expect(mockDispatch).toHaveBeenCalledWith(setSyncState("synced"))
  })
})
