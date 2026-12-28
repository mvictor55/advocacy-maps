import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import common from "../../public/locales/en/common.json"
import { NotFound } from "./NotFound"

const mockFlags = { livePagePolish: true, issuePages: true }
jest.mock("../featureFlags", () => ({ useFlags: () => mockFlags }))

// The page's real wording.
jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) =>
      key.split(".").reduce((o: any, part) => o?.[part], common) ?? key
  })
}))
jest.mock("next/head", () => ({
  __esModule: true,
  default: ({ children }: { children: ReactNode }) => <>{children}</>
}))
// The bare page the live site shows today.
jest.mock("next/error", () => ({
  __esModule: true,
  default: ({ statusCode }: { statusCode: number }) => (
    <p>{`bare error page ${statusCode}`}</p>
  )
}))

const hrefs = () =>
  screen.getAllByRole("link").map(link => link.getAttribute("href"))

describe("the page for an address with nothing at it", () => {
  it("says so and offers the issue search, Issues and Bills", () => {
    mockFlags.livePagePolish = true
    mockFlags.issuePages = true
    render(<NotFound />)

    expect(
      screen.getByRole("heading", { level: 1, name: "Page not found" })
    ).toBeInTheDocument()
    expect(document.title).toBe(
      "Page not found | MAPLE: Massachusetts Platform for Legislative Engagement"
    )

    // The search goes to the issues page, which answers "?q=".
    const search = screen.getByRole("search")
    expect(search).toHaveAttribute("action", "/issues")
    expect(search).toHaveAttribute("method", "get")
    const box = screen.getByRole("searchbox", {
      name: "Search this session's proposals"
    })
    expect(box).toHaveAttribute("name", "q")
    expect(screen.getByRole("button", { name: "Search" })).toBeInTheDocument()

    expect(screen.getByRole("link", { name: "Browse issues" })).toHaveAttribute(
      "href",
      "/issues"
    )
    expect(screen.getByRole("link", { name: "Browse bills" })).toHaveAttribute(
      "href",
      "/bills"
    )
    expect(hrefs()).toEqual(["/issues", "/bills"])
    expect(screen.queryByText(/bare error page/)).not.toBeInTheDocument()
  })

  it("offers Bills and the home page where the issue pages are off", () => {
    mockFlags.livePagePolish = true
    mockFlags.issuePages = false
    render(<NotFound />)

    expect(
      screen.getByRole("heading", { level: 1, name: "Page not found" })
    ).toBeInTheDocument()
    expect(screen.queryByRole("search")).not.toBeInTheDocument()
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument()
    expect(hrefs()).toEqual(["/bills", "/"])
    expect(
      screen.getByRole("link", { name: "Go to the home page" })
    ).toBeInTheDocument()
  })

  it("is the bare page the live site shows where livePagePolish is off", () => {
    mockFlags.livePagePolish = false
    mockFlags.issuePages = true
    render(<NotFound />)

    expect(screen.getByText("bare error page 404")).toBeInTheDocument()
    expect(screen.queryByRole("heading")).not.toBeInTheDocument()
    expect(screen.queryByRole("link")).not.toBeInTheDocument()
    expect(screen.queryByRole("search")).not.toBeInTheDocument()
  })
})
