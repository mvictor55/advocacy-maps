import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import { SignedOut } from "./ctas"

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
