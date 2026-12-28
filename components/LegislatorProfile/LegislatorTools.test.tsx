import "@testing-library/jest-dom"
import { fireEvent, render, screen } from "@testing-library/react"

import { LegislatorTools, parseBillNumber } from "./LegislatorTools"

const push = jest.fn()
jest.mock("next/router", () => ({ useRouter: () => ({ push }) }))
jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))

describe("parseBillNumber", () => {
  it("reads a bill number however it is typed", () => {
    expect(parseBillNumber("H.1234")).toBe("H1234")
    expect(parseBillNumber(" s 56 ")).toBe("S56")
    expect(parseBillNumber("hd.4302")).toBe("HD4302")
  })

  it("refuses anything else", () => {
    expect(parseBillNumber("")).toBeUndefined()
    expect(parseBillNumber("housing")).toBeUndefined()
    expect(parseBillNumber("H12/../x")).toBeUndefined()
  })
})

describe("LegislatorTools", () => {
  beforeEach(() => push.mockReset())

  it("links to Ask MAPLE and opens the brief for a bill number", () => {
    render(
      <LegislatorTools
        court={194}
        sponsoredBills={["H100", "H4302", "H2000", "H50"]}
        askMaple
        brief
      />
    )

    expect(
      screen.getByRole("link", { name: "tools.askMaple.open" })
    ).toHaveAttribute("href", "/chat")

    fireEvent.change(screen.getByLabelText("tools.brief.billNumber"), {
      target: { value: "s.56" }
    })
    fireEvent.click(screen.getByRole("button", { name: "tools.brief.open" }))
    expect(push).toHaveBeenCalledWith("/brief/194/S56")

    // Their three newest bills, as shortcuts.
    expect(screen.getByRole("link", { name: "H.4302" })).toHaveAttribute(
      "href",
      "/brief/194/H4302"
    )
    expect(screen.getByRole("link", { name: "H.2000" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "H.100" })).toBeInTheDocument()
    expect(screen.queryByRole("link", { name: "H.50" })).not.toBeInTheDocument()
  })

  it("asks again when what was typed isn't a bill number", () => {
    render(<LegislatorTools court={194} askMaple brief />)
    fireEvent.change(screen.getByLabelText("tools.brief.billNumber"), {
      target: { value: "housing" }
    })
    fireEvent.click(screen.getByRole("button", { name: "tools.brief.open" }))
    expect(push).not.toHaveBeenCalled()
    expect(screen.getByText("tools.brief.invalid")).toBeInTheDocument()
  })

  it("shows only the tools that are switched on", () => {
    const { container, rerender } = render(
      <LegislatorTools court={194} askMaple brief={false} />
    )
    expect(screen.getByText("tools.askMaple.title")).toBeInTheDocument()
    expect(screen.queryByText("tools.brief.title")).not.toBeInTheDocument()

    rerender(<LegislatorTools court={194} askMaple={false} brief={false} />)
    expect(container).toBeEmptyDOMElement()
  })
})
