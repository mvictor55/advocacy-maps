import "@testing-library/jest-dom"
import { render, screen, within } from "@testing-library/react"
import i18next from "i18next"
import committees from "public/locales/en/committees.json"
import committeeWork from "public/locales/en/committeeWork.json"
import { ISSUE_COMMITTEES } from "functions/src/shared"
import { CommitteeDirectory } from "./CommitteeDirectory"
import type { CommitteeEntry } from "./load"
import { mayHavePage } from "./pages"

const mockI18n = i18next.createInstance()
mockI18n.init({
  lng: "en",
  resources: { en: { committees, committeeWork } },
  interpolation: { escapeValue: false }
})
jest.mock("next-i18next", () => ({
  useTranslation: (ns: string | string[]) => ({
    t: mockI18n.getFixedT("en", ns as any),
    i18n: { language: "en" }
  })
}))
jest.mock("next/router", () => ({ useRouter: () => ({ query: {} }) }))
jest.mock("typesense", () => ({ SearchClient: jest.fn() }))
jest.mock("../hearing/hearing", () => ({}))

const entry = (
  code: string,
  name: string,
  kind: CommitteeEntry["kind"]
): CommitteeEntry => ({ code, name, kind, description: `Words on ${name}.` })

describe("CommitteeDirectory", () => {
  it("lists the committees under their chamber, with what each does", () => {
    render(
      <CommitteeDirectory
        court={194}
        committees={[
          entry("J11", "Joint Committee on Financial Services", "Joint"),
          entry("J99", "Joint Committee on Ponds", "Joint"),
          entry("H34", "House Committee on Ways and Means", "House")
        ]}
      />
    )
    const joint = within(
      screen.getByRole("region", { name: "Joint committees" })
    )
    expect(joint.getAllByRole("link").map(a => a.getAttribute("href"))).toEqual(
      ["/committees/194/J11", "/committees/194/J99"]
    )
    expect(joint.getByText(committeeWork.J11)).toBeInTheDocument()
    // The Legislature's own words where MAPLE has written none.
    expect(
      joint.getByText("Words on Joint Committee on Ponds.")
    ).toBeInTheDocument()
    expect(
      screen.getByRole("region", { name: "House committees" })
    ).toBeInTheDocument()
    expect(screen.queryByText("Senate committees")).toBeNull()
  })

  it("says so where no committee has bills yet, or none could be read", () => {
    const { rerender } = render(
      <CommitteeDirectory court={194} committees={[]} />
    )
    expect(
      screen.getByText("No committee has bills in the 2025–2026 session yet.")
    ).toBeInTheDocument()
    rerender(<CommitteeDirectory court={194} committees={null} />)
    expect(screen.getByText(/could not read the committees/)).toBeVisible()
  })
})

it("has a description for every committee behind an issue", () => {
  const codes = Object.values(ISSUE_COMMITTEES)
    .flat()
    .filter(code => mayHavePage(194, code))
  expect(codes).toHaveLength(29)
  for (const code of codes) expect(committeeWork).toHaveProperty(code)
})
