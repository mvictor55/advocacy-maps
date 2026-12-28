import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import { CreateTestimony, SignedOut } from "./ctas"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))

// Where the signInResume flag is read from the address.
let mockQuery: Record<string, string> = {}
jest.mock("next/compat/router", () => ({
  useRouter: () => ({ query: mockQuery })
}))

// The button is tested on its own; here it shows where it would lead.
jest.mock("../../auth", () => ({
  useAuth: () => ({ user: null }),
  SignInWithButton: ({ href, label }: { href?: string; label?: string }) =>
    href ? (
      <a href={href}>{label ?? "logInSignUp"}</a>
    ) : (
      <button>{label ?? "logInSignUp"}</button>
    )
}))

let mockPublish: Record<string, unknown> = {}
jest.mock("../hooks", () => ({
  usePublishState: () => mockPublish,
  formUrl: (
    billId: string,
    court: number,
    step: string,
    ballotQuestionId?: string
  ) =>
    `/submit-testimony?billId=${billId}&court=${court}&step=${step}${
      ballotQuestionId ? `&ballotQuestionId=${ballotQuestionId}` : ""
    }`
}))

beforeEach(() => {
  mockQuery = {}
  mockPublish = { bill: { id: "H1234", court: 194 } }
})

describe("the testimony panel for a signed-out reader", () => {
  it("opens the sign-in window, as it always has", () => {
    render(<SignedOut />)
    expect(screen.getByText("panel.signedOut.title")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "logInSignUp" })).toBeVisible()
    expect(screen.queryByRole("link")).not.toBeInTheDocument()
  })

  it("with signInResume on, leads to the log-in page for this bill's testimony form", () => {
    mockQuery = { signInResume: "enabled" }
    render(<SignedOut />)
    expect(screen.getByRole("link", { name: "logInSignUp" })).toHaveAttribute(
      "href",
      "/login?redirect=%2Fsubmit-testimony%3FbillId%3DH1234%26court%3D194%26step%3Dposition"
    )
  })

  it("as a button alone, is the panel's own button under the panel's title", () => {
    const { container } = render(<SignedOut asButton />)
    // One button, named for what signing in is for; no panel, no drawing.
    expect(
      screen.getByRole("button", { name: "panel.signedOut.title" })
    ).toBeVisible()
    expect(screen.getAllByText("panel.signedOut.title")).toHaveLength(1)
    expect(container.querySelector("img")).not.toBeInTheDocument()
    expect(screen.queryByRole("link")).not.toBeInTheDocument()
  })

  it("as a button alone with signInResume on, leads where the panel's button leads", () => {
    mockQuery = { signInResume: "enabled" }
    const panel = render(<SignedOut />)
    const href = screen.getByRole("link").getAttribute("href")
    panel.unmount()

    render(<SignedOut asButton />)
    expect(
      screen.getByRole("link", { name: "panel.signedOut.title" })
    ).toHaveAttribute("href", href)
    expect(href).toContain("%2Fsubmit-testimony%3FbillId%3DH1234")
  })

  it("leads to the ballot question's form from a ballot question", () => {
    mockQuery = { signInResume: "enabled" }
    mockPublish = {
      bill: { id: "H5004", court: 194 },
      ballotQuestionId: "25-14"
    }
    render(<SignedOut variant="ballotQuestion" />)
    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      "/login?redirect=%2Fsubmit-testimony%3FbillId%3DH5004%26court%3D194%26step%3Dposition%26ballotQuestionId%3D25-14"
    )
  })
})

describe("the testimony panel of a bill whose proposal has a new number", () => {
  const writesOn = { id: "S2619", court: 194 }
  const form = "/submit-testimony?billId=S2619&court=194&step=position"

  it("sends new testimony to the number that carries the proposal now", () => {
    render(<CreateTestimony writesOn={writesOn} />)
    expect(screen.getByText("panel.writesOn.title")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "panel.writesOn.label" })
    ).toHaveAttribute("href", form)
  })

  it("sends a signed-out reader there too, once they have signed in", () => {
    mockQuery = { signInResume: "enabled" }
    render(<SignedOut writesOn={writesOn} />)
    expect(screen.getByText("panel.writesOn.signIn")).toBeInTheDocument()
    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      `/login?redirect=${encodeURIComponent(form)}`
    )
  })

  it("is this bill's own otherwise", () => {
    render(<CreateTestimony />)
    expect(
      screen.getByRole("button", { name: "panel.createTestimony.label" })
    ).toHaveAttribute(
      "href",
      "/submit-testimony?billId=H1234&court=194&step=position"
    )
  })
})
