import "@testing-library/jest-dom"
import { fireEvent, render, screen } from "@testing-library/react"
import { createFakeTestimonyReport } from "components/moderation/setUp/MockRecords"
import { RequestRemovalButton } from "./RequestRemovalButton"

jest.mock("next-i18next", () => ({
  useTranslation: (_ns: string, opts?: { keyPrefix?: string }) => ({
    t: (key: string) => (opts?.keyPrefix ? `${opts.keyPrefix}.${key}` : key)
  })
}))
const mockAsk = jest.fn()
jest.mock("components/api/report", () => ({
  useReportTestimony: () => ({
    mutate: mockAsk,
    isLoading: false,
    isError: false,
    isSuccess: false
  })
}))

const cosign = {
  ...createFakeTestimonyReport().testimony,
  id: "t-mine",
  content: "",
  cosignOfId: "t-rosa",
  cosignOfAuthorUid: "rosa"
}

describe("asking for a cosign to be removed", () => {
  it("opens testimony's request form, worded for a cosign, and sends it to the moderators", () => {
    render(<RequestRemovalButton cosign={cosign} />)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "cosign.askToRemove" }))

    expect(screen.getByText("reportModal.cosign.title")).toBeInTheDocument()
    expect(screen.getByText("reportModal.cosign.rescind")).toBeInTheDocument()
    expect(screen.queryByText("reportModal.rescind")).not.toBeInTheDocument()
    expect(screen.queryByText("reportModal.wrongBill")).not.toBeInTheDocument()

    fireEvent.click(screen.getByLabelText("reportModal.cosign.wrong"))
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "I meant to cosign Lee's." }
    })
    fireEvent.submit(screen.getByRole("textbox").closest("form")!)
    expect(mockAsk).toHaveBeenCalledWith({
      report: {
        reason: "reportModal.cosign.wrong",
        additionalInformation: "I meant to cosign Lee's."
      },
      testimony: cosign
    })
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })
})
