import "@testing-library/jest-dom"
import { fireEvent, render, screen } from "@testing-library/react"
import { useRouter } from "next/router"
import VerifyEmailModal from "./VerifyEmailModal"

jest.mock("next/router", () => ({ useRouter: jest.fn() }))
// Where the signInResume flag is read from the address.
let mockQuery: Record<string, string> = {}
jest.mock("next/compat/router", () => ({
  useRouter: () => ({ query: mockQuery })
}))
jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))
// The check for a verified email reaches Firebase, and is not what is tested.
jest.mock("./hooks", () => ({
  useRecheckEmailVerified: () => ({
    execute: jest.fn(),
    reset: jest.fn(),
    loading: false
  })
}))

/** The window, shown over the page at this path. */
const over = (pathname: string, onHide = jest.fn()) => {
  jest.mocked(useRouter).mockReturnValue({ pathname } as any)
  render(<VerifyEmailModal show onHide={onHide} />)
  return onHide
}

describe("VerifyEmailModal", () => {
  beforeEach(() => {
    mockQuery = {}
  })

  it("leads on to the profile from the rest of the site", () => {
    over("/bills")
    expect(screen.getByRole("link", { name: "setUpProfile" })).toHaveAttribute(
      "href",
      "/edit-profile"
    )
  })

  it("carries on with the guided sign-up beneath it, rather than leave it", () => {
    const onHide = over("/get-started")
    expect(screen.queryByRole("link")).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "continue" }))
    expect(onHide).toHaveBeenCalledTimes(1)
  })

  it("carries on with the log-in page beneath it when signInResume is on", () => {
    mockQuery = { signInResume: "enabled" }
    const onHide = over("/login")
    expect(screen.queryByRole("link")).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "continue" }))
    expect(onHide).toHaveBeenCalledTimes(1)
  })

  it("leads on to the profile from the log-in page while signInResume is off", () => {
    over("/login")
    expect(screen.getByRole("link", { name: "setUpProfile" })).toHaveAttribute(
      "href",
      "/edit-profile"
    )
  })
})
