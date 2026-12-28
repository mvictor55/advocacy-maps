import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import type { ComparePageProps } from "./loadCompare"
import { TextCompare } from "./TextCompare"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key,
    i18n: { language: "en" }
  })
}))

const page: ComparePageProps = {
  issue: { id: "health-costs", court: 194, name: null },
  part: { id: 5162, name: "Ponds", isHearing: true },
  outside: false,
  thread: "H1",
  from: { id: "H1", title: "An Act about ponds" },
  to: { id: "H90", title: "An Act about pond safety" },
  counts: { same: 1, changed: 1, added: 1, removed: 1 },
  words: { from: 40, to: 55 },
  sections: [
    { kind: "new", number: "1", text: "A list of ponds shall be published." },
    {
      kind: "changed",
      number: "2",
      fromNumber: "1",
      text: "Fenced on three sides.",
      parts: [
        { kind: "kept", text: "Fenced on " },
        { kind: "removed", text: "four" },
        { kind: "added", text: "three" },
        { kind: "kept", text: " sides." }
      ]
    },
    { kind: "same", number: "3", fromNumber: "2", text: "Reports are yearly." },
    { kind: "removed", fromNumber: "3", text: "Takes effect in 2027." }
  ]
}

describe("TextCompare", () => {
  it("names the two bills and counts what differs", () => {
    render(<TextCompare {...page} />)
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: 'compare.title {"from":"H.1","to":"H.90"}'
      })
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        /compare\.counts \{"to":"H\.90","from":"H\.1","total":3,"same":1,"changed":1,"added":1,"removed":1\}/
      )
    ).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "compare.back" })).toHaveAttribute(
      "href",
      "/issues/194/health-costs/5162/H1"
    )
  })

  it("marks the words a changed section gained and lost", () => {
    const { container } = render(<TextCompare {...page} />)
    expect(
      Array.from(container.querySelectorAll("details ins"), e => e.textContent)
    ).toEqual(["three"])
    expect(
      Array.from(container.querySelectorAll("details del"), e => e.textContent)
    ).toEqual(["four"])
    // Changed and new sections are open; one that is the same is folded.
    expect(
      Array.from(container.querySelectorAll("details"), d => d.open)
    ).toEqual([true, true, false, false])
  })

  it("lists the sections that were left out, and says where each stood", () => {
    render(<TextCompare {...page} />)
    expect(
      screen.getByText('compare.section_of {"number":"3","bill":"H.1"}')
    ).toBeInTheDocument()
    expect(
      screen.getByText('compare.kind.same {"number":"2","bill":"H.1"}')
    ).toBeInTheDocument()
  })

  it("shows a changed section plain where the texts were too long to mark", () => {
    const long: ComparePageProps = {
      ...page,
      sections: [{ ...page.sections[1], parts: null } as never]
    }
    const { container } = render(<TextCompare {...long} />)
    expect(screen.getByText("compare.unmarked")).toBeInTheDocument()
    expect(container.querySelector("details ins")).toBeNull()
    expect(screen.getByText("Fenced on three sides.")).toBeInTheDocument()
  })
})
