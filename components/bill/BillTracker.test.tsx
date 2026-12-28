import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import { Stage } from "components/db/useBillStatus"
import { BillTrackerView } from "./BillTracker"
import { BillTracker } from "./types"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))

const tracker = {
  id: "H1",
  court: 194,
  prediction: { status: Stage.firstChamber }
} as unknown as BillTracker

const stages = (container: HTMLElement) =>
  [...container.querySelectorAll(".stage-title")].map(e => e.textContent)

describe("BillTrackerView", () => {
  it("names its stages in its own words, as on the live bill page", () => {
    const { container } = render(<BillTrackerView tracker={tracker} />)
    expect(screen.getByText("bill.bill_tracker")).toBeInTheDocument()
    expect(stages(container)).toEqual([
      "Bill Introduced",
      "First Committee",
      "Second Committee",
      "First Chamber",
      "Second Chamber",
      "Signed By Governor"
    ])
  })

  it("names them in the words a page passes in, where it does", () => {
    const { container } = render(
      <BillTrackerView
        tracker={tracker}
        stageName={stage => `named ${stage}`}
      />
    )
    expect(stages(container)).toEqual(
      Object.values(Stage).map(stage => `named ${stage}`)
    )
    expect(screen.queryByText("First Chamber")).not.toBeInTheDocument()
  })
})
