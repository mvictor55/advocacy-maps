import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import { Bill } from "../../db"
import { PanelStatus } from "../hooks"
import { TestimonyFormPanel } from "./TestimonyFormPanel"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))

jest.mock("next/compat/router", () => ({
  useRouter: () => ({ query: {} })
}))

jest.mock("../../hooks", () => ({ useAppDispatch: () => jest.fn() }))

jest.mock("../../auth", () => ({
  useAuth: () => ({ user: { uid: "reader-1" } }),
  SignInWithButton: ({ label }: { label?: string }) => (
    <button>{label ?? "logInSignUp"}</button>
  )
}))

let mockStatus: PanelStatus = "signedOut"
jest.mock("../hooks", () => ({
  usePanelStatus: () => mockStatus,
  usePublishState: () => ({ bill: { id: "H1234", court: 194 } }),
  resolveBill: () => ({ type: "publish/resolveBill" }),
  formUrl: (billId: string, court: number, step: string) =>
    `/submit-testimony?billId=${billId}&court=${court}&step=${step}`
}))

// The reader's own testimony and the thank-you window read the publish
// service; here they only show that they are the part chosen.
jest.mock("./YourTestimony", () => ({
  YourTestimony: () => <div data-testid="your-testimony" />
}))
jest.mock("./ThankYouModal", () => ({ ThankYouModal: () => null }))

const bill = { id: "H1234", court: 194 } as Bill

function html(signedOutAsButton: boolean) {
  const { container, unmount } = render(
    <TestimonyFormPanel bill={bill} signedOutAsButton={signedOutAsButton} />
  )
  const markup = container.innerHTML
  unmount()
  return markup
}

describe("the testimony panel with its signed-out state as a button", () => {
  it("is the sign-in button alone for a signed-out reader", () => {
    mockStatus = "signedOut"
    const { container } = render(
      <TestimonyFormPanel bill={bill} signedOutAsButton />
    )
    expect(
      screen.getByRole("button", { name: "panel.signedOut.title" })
    ).toBeVisible()
    expect(container.querySelector("img")).not.toBeInTheDocument()
  })

  it("is the full panel for a signed-out reader where it is not asked for", () => {
    mockStatus = "signedOut"
    const { container } = render(<TestimonyFormPanel bill={bill} />)
    expect(screen.getByText("panel.signedOut.title")).toBeVisible()
    expect(screen.getByRole("button", { name: "logInSignUp" })).toBeVisible()
    expect(container.querySelector("img")).toBeInTheDocument()
  })

  // Everything a signed-in reader can see in the panel.
  const signedIn: PanelStatus[] = [
    "loading",
    "unverified",
    "noTestimony",
    "createInProgress",
    "published",
    "editInProgress",
    "pendingUpgrade",
    "pendingLegislator"
  ]
  it.each(signedIn)("leaves the panel as it is when %s", status => {
    mockStatus = status
    const usual = html(false)
    expect(usual).not.toBe("")
    expect(html(true)).toBe(usual)
  })

  it("leaves the signed-in panels their titles and drawing", () => {
    mockStatus = "noTestimony"
    const { container } = render(
      <TestimonyFormPanel bill={bill} signedOutAsButton />
    )
    expect(screen.getByText("panel.createTestimony.title")).toBeVisible()
    expect(
      screen.getByRole("button", { name: "panel.createTestimony.label" })
    ).toBeVisible()
    expect(container.querySelector("img")).toBeInTheDocument()
  })
})
