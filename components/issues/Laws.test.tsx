import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import { Laws } from "./Laws"
import { readLaws } from "./laws"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key} ${JSON.stringify(options)}` : key
  })
}))

const names = {
  chapters: { "62": "TAXATION OF INCOMES" },
  acts: {},
  unlisted: []
}
const view = (changes: string[], repeals: string[] = []) => ({
  bill: "H341",
  laws: readLaws(changes, repeals, names)
})

describe("the list of laws on a proposal's page", () => {
  it("names each law, with a link, and says where the list comes from", () => {
    render(<Laws view={view(["GL 62:5", "GL 62:5D (new)"])} />)
    expect(screen.getByText('laws.who {"bill":"H.341"}')).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /Taxation/ })).toHaveAttribute(
      "href",
      "https://malegislature.gov/Laws/GeneralLaws/Chapter62"
    )
    expect(screen.getByRole("link", { name: "5" })).toHaveAttribute(
      "href",
      "https://malegislature.gov/Laws/GeneralLaws/Chapter62/Section5"
    )
    expect(screen.getByText(/5D/)).toHaveTextContent("5D (laws.new)")
  })

  it("folds a long list away", () => {
    render(
      <Laws
        view={view(Array.from({ length: 9 }, (_, i) => `GL ${100 + i}:1`))}
      />
    )
    expect(screen.getByText('laws.more {"count":3}')).toBeInTheDocument()
  })

  it("says what it changed once the bill is law", () => {
    render(<Laws inLaw view={view([], ["GL 62:5"])} />)
    expect(screen.getByText("laws.title_law")).toBeInTheDocument()
    expect(screen.getByText(/laws.repealed/)).toBeInTheDocument()
  })

  it("says a new section has no number", () => {
    render(<Laws view={view(["GL 62:a-new-section (new)"])} />)
    expect(screen.getByText(/laws.unnumbered/)).toBeInTheDocument()
  })
})
