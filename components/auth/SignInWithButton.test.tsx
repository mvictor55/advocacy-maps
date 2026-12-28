import "@testing-library/jest-dom"
import { fireEvent, render, screen } from "@testing-library/react"
import SignInWithButton from "./SignInWithButton"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))
const mockDispatch = jest.fn()
jest.mock("../hooks", () => ({ useAppDispatch: () => mockDispatch }))

beforeEach(() => mockDispatch.mockClear())

describe("SignInWithButton", () => {
  it("opens the sign-in window", () => {
    render(<SignInWithButton />)
    expect(screen.queryByRole("link")).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "logInSignUp" }))
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({ payload: "start" })
    )
  })

  it("given an address, leads there in place of opening the window", () => {
    const form = "/login?redirect=%2Fsubmit-testimony%3FbillId%3DH1234"
    render(<SignInWithButton href={form} label="Add testimony" />)
    const button = screen.getByRole("button", { name: "Add testimony" })
    expect(button).toHaveAttribute("href", form)
    button.addEventListener("click", e => e.preventDefault())
    fireEvent.click(button)
    expect(mockDispatch).not.toHaveBeenCalled()
  })
})
