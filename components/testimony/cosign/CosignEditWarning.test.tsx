import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import type { Testimony } from "components/db"
import { CosignEditWarning } from "./CosignEditWarning"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key
  })
}))

const testimony = (more: object = {}) =>
  ({ position: "endorse", cosignCount: 12, ...more } as Testimony)

describe("CosignEditWarning", () => {
  it("says the cosigners will be told, where the position stays", () => {
    render(<CosignEditWarning publication={testimony()} position="endorse" />)
    expect(screen.getByRole("status")).toHaveTextContent(
      'cosign.editWarning.keeps {"count":12}'
    )
  })

  it("says the count starts again, where the edit changes sides", () => {
    render(<CosignEditWarning publication={testimony()} position="oppose" />)
    const warning = screen.getByRole("status")
    expect(warning).toHaveTextContent(
      'cosign.editWarning.changes.endorse {"count":12}'
    )
    expect(warning).toHaveTextContent("cosign.editWarning.startsAgain")
  })

  it.each([
    ["nobody has cosigned", { cosignCount: 0 }],
    ["has never been tallied", { cosignCount: undefined }],
    ["is on a ballot question", { ballotQuestionId: "25-14" }],
    ["is to a conference", { conferenceId: "S1-H2" }]
  ])("shows nothing on testimony that %s", (_, more) => {
    const { container } = render(
      <CosignEditWarning publication={testimony(more)} position="oppose" />
    )
    expect(container).toBeEmptyDOMElement()
  })
})
