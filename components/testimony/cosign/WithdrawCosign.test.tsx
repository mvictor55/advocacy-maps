import "@testing-library/jest-dom"
import { act, fireEvent, render, screen } from "@testing-library/react"
import type { Testimony } from "components/db"
import { WithdrawCosignButton } from "./WithdrawCosign"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key
  })
}))

let mockQuery: Record<string, string> = {}
jest.mock("next/compat/router", () => ({
  useRouter: () => ({ query: mockQuery })
}))

const mockWithdraw = jest.fn()
jest.mock("components/db", () => ({
  withdrawCosign: (request: unknown) => mockWithdraw(request)
}))
const mockDispatch = jest.fn()
jest.mock("components/hooks", () => ({ useAppDispatch: () => mockDispatch }))
jest.mock("components/publish/redux", () => ({
  testimonyChangedElsewhere: () => ({ type: "publish/changedElsewhere" })
}))
jest.mock("./loadCosignParent", () => ({
  loadCosignParent: jest.fn(async () => ({ fullName: "Rosa Quill" }))
}))

const cosign = {
  id: "t-mine",
  billId: "H1234",
  court: 194,
  authorUid: "reader",
  position: "endorse",
  content: "I agree.",
  cosignOfId: "t-rosa",
  cosignOfAuthorUid: "rosa"
} as unknown as Testimony

const button = (name: string) => screen.queryByRole("button", { name })
const open = async () => {
  fireEvent.click(button("cosign.withdraw.button")!)
  // The name of whose testimony it cosigns is read once.
  await act(async () => {})
}
const confirm = () =>
  act(async () => button("cosign.withdraw.confirm")!.click())

beforeEach(() => {
  mockQuery = { billCosigns: "enabled" }
  mockWithdraw.mockReset().mockResolvedValue({ data: { deleted: true } })
  mockDispatch.mockClear()
})

describe("where withdrawing is offered", () => {
  it("is offered on a cosign of bill testimony", () => {
    render(<WithdrawCosignButton cosign={cosign} />)
    expect(button("cosign.withdraw.button")).toBeInTheDocument()
  })

  it("is not offered while the flag is off", () => {
    mockQuery = {}
    const { container } = render(<WithdrawCosignButton cosign={cosign} />)
    expect(container).toBeEmptyDOMElement()
  })

  it("is not offered on plain testimony, or a cosign on a conference", () => {
    const { container, rerender } = render(
      <WithdrawCosignButton
        cosign={{ ...cosign, cosignOfId: null, cosignOfAuthorUid: null }}
      />
    )
    expect(container).toBeEmptyDOMElement()
    rerender(
      <WithdrawCosignButton cosign={{ ...cosign, conferenceId: "c-1" }} />
    )
    expect(container).toBeEmptyDOMElement()
    rerender(<WithdrawCosignButton />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe("withdrawing", () => {
  it("asks first, naming what comes off and what stays", async () => {
    render(<WithdrawCosignButton cosign={cosign} />)
    await open()
    const dialog = screen.getByRole("dialog")
    expect(dialog).toHaveAccessibleName("cosign.withdraw.title")
    expect(dialog).toHaveTextContent(
      'cosign.withdraw.what {"name":"Rosa Quill","bill":"H.1234"}'
    )
    expect(dialog).toHaveTextContent("cosign.withdraw.after")
    expect(dialog).toHaveTextContent("cosign.withdraw.kept")
    expect(mockWithdraw).not.toHaveBeenCalled()
  })

  it("does nothing when the reader keeps their cosign", async () => {
    render(<WithdrawCosignButton cosign={cosign} />)
    await open()
    fireEvent.click(button("cosign.withdraw.keep")!)
    expect(screen.queryByText("cosign.withdraw.title")).toBeNull()
    expect(mockWithdraw).not.toHaveBeenCalled()
    expect(mockDispatch).not.toHaveBeenCalled()
  })

  it("withdraws the cosign itself, then says it is done", async () => {
    const onWithdrawn = jest.fn()
    render(<WithdrawCosignButton cosign={cosign} onWithdrawn={onWithdrawn} />)
    await open()
    await confirm()
    expect(mockWithdraw).toHaveBeenCalledTimes(1)
    expect(mockWithdraw).toHaveBeenCalledWith({ publicationId: "t-mine" })
    expect(onWithdrawn).toHaveBeenCalledTimes(1)
    // The page reads the reader's testimony on the bill afresh.
    expect(mockDispatch).toHaveBeenCalledWith({
      type: "publish/changedElsewhere"
    })
    expect(screen.getByRole("status")).toHaveTextContent("cosign.withdraw.done")
    expect(button("cosign.withdraw.confirm")).toBeNull()
  })

  it("still says it is done once the page has no cosign to show", async () => {
    const { rerender } = render(<WithdrawCosignButton cosign={cosign} />)
    await open()
    await confirm()
    rerender(<WithdrawCosignButton />)
    expect(screen.getByRole("status")).toHaveTextContent("cosign.withdraw.done")
    fireEvent.click(button("cosign.modal.done")!)
    expect(screen.queryByText("cosign.withdraw.done")).toBeNull()
  })

  it("cannot be pressed twice, or closed, while it is on its way", async () => {
    let finish = (_: unknown) => {}
    mockWithdraw.mockReturnValue(new Promise(resolve => (finish = resolve)))
    render(<WithdrawCosignButton cosign={cosign} />)
    await open()
    await confirm()
    expect(button("cosign.withdraw.busy")).toBeDisabled()
    expect(button("cosign.withdraw.keep")).toBeDisabled()
    expect(button("Close")).toBeNull()
    await act(async () => finish({ data: { deleted: true } }))
    expect(screen.getByRole("status")).toBeInTheDocument()
  })

  it("says so when it fails, and lets the reader try again", async () => {
    mockWithdraw.mockRejectedValueOnce(new Error("offline"))
    const onWithdrawn = jest.fn()
    render(<WithdrawCosignButton cosign={cosign} onWithdrawn={onWithdrawn} />)
    await open()
    await confirm()
    expect(screen.getByRole("alert")).toHaveTextContent(
      "cosign.withdraw.failed"
    )
    expect(onWithdrawn).not.toHaveBeenCalled()
    await confirm()
    expect(onWithdrawn).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole("alert")).toBeNull()
  })
})
