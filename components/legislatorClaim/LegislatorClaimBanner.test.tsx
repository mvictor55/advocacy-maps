import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { requestLegislatorClaim } from "./api"
import { LegislatorClaimBanner } from "./LegislatorClaimBanner"

let account: { user: any; claims?: any }
const refreshClaims = jest.fn()

jest.mock(
  "next-i18next",
  () => jest.requireActual("./testTranslations").mockTranslations
)
jest.mock("./api", () => ({
  requestLegislatorClaim: jest.fn(),
  errorCode: (err: any) => err?.code
}))
jest.mock("components/auth", () => ({ useAuth: () => account }))
jest.mock("components/auth/hooks", () => ({
  useRefreshClaims: () => refreshClaims,
  useRecheckEmailVerified: () => ({ execute: jest.fn(), loading: false })
}))
jest.mock("components/db", () => ({
  useProfile: () => ({ profile: { memberId: "E_X1" } }),
  useMember: () => ({ member: { Name: "Pat Example" } })
}))

const request = requestLegislatorClaim as unknown as jest.Mock
const stands = (status: string) =>
  request.mockResolvedValue({ data: { status } })

const pending = (emailVerified = true) => ({
  user: { uid: "staff", email: "aide@mahouse.gov", emailVerified },
  claims: { role: "pendingLegislator" }
})

beforeEach(() => {
  account = pending()
  request.mockReset()
  refreshClaims.mockReset()
})

it("shows nothing for other accounts", () => {
  account = { ...pending(), claims: { role: "user" } }
  const { container } = render(<LegislatorClaimBanner />)
  expect(container).toBeEmptyDOMElement()
  expect(request).not.toHaveBeenCalled()
})

it("asks for the email to be verified before anything is sent", () => {
  account = pending(false)
  render(<LegislatorClaimBanner />)
  expect(screen.getByText(/click the link we sent to aide@/)).toBeVisible()
  expect(request).not.toHaveBeenCalled()
})

it("says that the office was emailed, and sends the link again", async () => {
  stands("linkSent")
  render(<LegislatorClaimBanner />)
  const again = await screen.findByRole("button", {
    name: "Send the link again"
  })
  expect(request).toHaveBeenCalledTimes(1)
  expect(request).toHaveBeenLastCalledWith({ resend: false })
  await userEvent.click(again)
  expect(request).toHaveBeenLastCalledWith({ resend: true })
  expect(await screen.findByText(/We sent the link again/)).toBeVisible()
})

it.each([
  ["taken", /Another account already manages this page/],
  ["needsAdmin", /MAPLE will review it by hand/]
])("explains %s", async (status, message) => {
  stands(status)
  render(<LegislatorClaimBanner />)
  expect(await screen.findByText(message)).toBeVisible()
})

it("links to the page once it is theirs", async () => {
  stands("claimed")
  refreshClaims.mockImplementation(async () => {
    account = { ...account, claims: { role: "legislator" } }
  })
  const { rerender } = render(<LegislatorClaimBanner />)
  await screen.findByRole("status")
  expect(refreshClaims).toHaveBeenCalled()
  rerender(<LegislatorClaimBanner />)
  expect(screen.getByText("You now manage Pat Example’s page.")).toBeVisible()
  expect(screen.getByRole("link", { name: "See the page" })).toHaveAttribute(
    "href",
    expect.stringMatching(/^\/legislators\/\d+\/E_X1$/)
  )
})

it("reads the account's role again when the server says it has no request", async () => {
  request.mockRejectedValue({ code: "functions/permission-denied" })
  render(<LegislatorClaimBanner />)
  expect(await screen.findByRole("button", { name: "Try again" })).toBeVisible()
  expect(refreshClaims).toHaveBeenCalled()
})
