import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import type { Testimony } from "../db"
import { TestimonyItem } from "./TestimonyItem"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))
jest.mock("usehooks-ts", () => ({ useMediaQuery: () => false }))
jest.mock("components/api/report", () => ({
  useReportTestimony: () => ({ mutate: jest.fn() })
}))
jest.mock("components/publish/hooks", () => ({
  formUrl: () => "/submit-testimony"
}))
jest.mock("components/ViewAttachment", () => ({ ViewAttachment: () => null }))
jest.mock("components/testimony/TestimonyContent", () => ({
  TestimonyContent: ({ testimony }: { testimony: string }) => (
    <div data-testid="content">{testimony}</div>
  )
}))
jest.mock("./BillInfoHeader", () => ({ BillInfoHeader: () => null }))
jest.mock("./UserInfoHeader", () => ({ UserInfoHeader: () => null }))
jest.mock("components/testimony/cosign/CosignActions", () => ({
  CosignActions: ({ isOwn }: { isOwn: boolean }) => (
    <div data-testid="cosign-actions">{isOwn ? "own" : "not own"}</div>
  )
}))

const own = {
  id: "t-mine",
  billId: "H1234",
  court: 194,
  authorUid: "reader",
  fullName: "Ana Brook",
  position: "endorse",
  content: "My own words on this bill.",
  version: 1
} as unknown as Testimony

const cosign = {
  ...own,
  content: "I agree.",
  cosignOfId: "t-rosa",
  cosignOfAuthorUid: "rosa"
} as Testimony

const editLink = () =>
  screen.queryByRole("link", { name: /testimonyItem.edit/ })

describe("TestimonyItem", () => {
  it("links the reader's own testimony to the testimony form", () => {
    render(<TestimonyItem testimony={own} isUser onProfilePage={false} />)
    expect(editLink()).toHaveAttribute("href", "/submit-testimony")
    expect(screen.getByTestId("cosign-actions")).toHaveTextContent("own")
  })

  it("sends no cosign to the testimony form: its note is edited in place", () => {
    render(<TestimonyItem testimony={cosign} isUser onProfilePage={false} />)
    expect(editLink()).toBeNull()
    expect(screen.getByTestId("cosign-actions")).toHaveTextContent("own")
    expect(screen.getByTestId("content")).toHaveTextContent("I agree.")
  })

  it("says a cosign has no note rather than showing an empty card", () => {
    render(
      <TestimonyItem
        testimony={{ ...cosign, content: "" }}
        isUser={false}
        onProfilePage
      />
    )
    expect(screen.getByTestId("content")).toHaveTextContent("cosign.noNote")
    expect(screen.getByTestId("cosign-actions")).toHaveTextContent("not own")
  })

  it("offers nothing about cosigns on ballot question testimony", () => {
    render(
      <TestimonyItem
        testimony={{ ...own, ballotQuestionId: "25-14" }}
        isUser={false}
        onProfilePage={false}
        variant="ballotQuestion"
      />
    )
    expect(screen.queryByTestId("cosign-actions")).toBeNull()
  })
})
