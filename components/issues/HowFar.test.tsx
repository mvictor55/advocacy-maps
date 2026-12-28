import "@testing-library/jest-dom"
import { render, screen, within } from "@testing-library/react"
import { HowFar } from "./HowFar"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key,
    i18n: { language: "en" }
  })
}))

const progress = {
  heard: 6464,
  reported: 1616,
  passedOne: 323,
  passedBoth: 0,
  law: 0,
  study: 2800
}

describe("HowFar", () => {
  it("lists the steps in order, each with its count", () => {
    render(<HowFar progress={progress} scope="session" />)
    expect(
      screen.getByRole("heading", { name: "progress.title.session" })
    ).toBeInTheDocument()
    const steps = within(
      screen.getByRole("list", { name: "progress.steps_label" })
    ).getAllByRole("listitem")
    expect(steps.map(step => step.textContent)).toEqual([
      "progress.steps.heard6,464",
      'progress.steps.reported1,616progress.share {"share":"25%"}',
      'progress.steps.passedOne323progress.share {"share":"5%"}',
      'progress.steps.passedBoth0progress.share {"share":"0%"}',
      'progress.steps.law0progress.share {"share":"0%"}'
    ])
  })

  it("sets the bills sent to study apart from the steps", () => {
    render(<HowFar progress={progress} scope="issue" />)
    const aside = within(
      screen.getByRole("list", { name: "progress.study_label" })
    )
    expect(aside.getByRole("listitem")).toHaveTextContent(
      'progress.steps.study2,800progress.share {"share":"43.3%"}'
    )
  })

  it("draws no share for an issue with no bills", () => {
    render(
      <HowFar
        progress={{ ...progress, heard: 0, reported: 0, study: 0 }}
        scope="issue"
      />
    )
    expect(screen.getAllByText(/"share":"0%"/)).toHaveLength(5)
  })
})
