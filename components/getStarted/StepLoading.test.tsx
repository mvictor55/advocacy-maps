import "@testing-library/jest-dom"
import { fireEvent, render, screen } from "@testing-library/react"
import StepLoading from "./StepLoading"

jest.mock("next-i18next", () => ({
  // A key as itself.
  useTranslation: () => ({ t: (key: string) => key })
}))

/** The blocks that hold room for what is on the way. */
const ghosts = (container: HTMLElement) => container.querySelectorAll(".ghost")

describe("StepLoading", () => {
  it("says it is loading, in words a person can see", () => {
    render(<StepLoading />)
    expect(screen.getByRole("status")).toHaveTextContent("loading")
    expect(screen.getByText("loading")).toBeVisible()
  })

  it("says what is loading, where the piece can say", () => {
    render(<StepLoading label="Loading the bills" />)
    expect(screen.getByRole("status")).toHaveTextContent("Loading the bills")
    expect(screen.queryByText("loading")).not.toBeInTheDocument()
  })

  it("holds room for a list of choices, for the address box, or for a line", () => {
    const list = render(<StepLoading />)
    expect(ghosts(list.container)).toHaveLength(3)
    // The blocks are for the eye; a screen reader hears the line alone.
    expect(list.container.querySelector(".ghosts")).toHaveAttribute(
      "aria-hidden",
      "true"
    )
    list.unmount()
    const box = render(<StepLoading shape="box" />)
    expect(ghosts(box.container)).toHaveLength(1)
    box.unmount()
    const line = render(<StepLoading shape="line" />)
    expect(ghosts(line.container)).toHaveLength(0)
    expect(screen.getByRole("status")).toHaveTextContent("loading")
  })

  it("says so when the piece's code did not arrive, and offers to try again", () => {
    const retry = jest.fn()
    render(<StepLoading error={new Error("offline")} retry={retry} />)
    expect(screen.getByRole("alert")).toHaveTextContent("loadFailed")
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "retry" }))
    expect(retry).toHaveBeenCalled()
  })
})
