import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import type { Bill } from "../db"
import { Sponsors } from "./SponsorsAndCommittees"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))
jest.mock("./Cosponsors", () => ({ Cosponsors: () => null }))
window.matchMedia = jest.fn(() => ({
  matches: false,
  addEventListener: jest.fn(),
  removeEventListener: jest.fn()
})) as any

const show = (PrimarySponsor: object, Cosponsors: object[] = []) =>
  render(
    <Sponsors
      bill={
        { id: "H1", content: { PrimarySponsor, Cosponsors } } as any as Bill
      }
    />
  )
// What a conference committee's report lists: the committee, named after what
// it met on.
const REPORT = { Id: null, Name: "Pond Safety", Type: 2 }

describe("the sponsors on the older bill page", () => {
  it("lead with who filed the bill", () => {
    show({ Id: "AXP1", Name: "Ada Pond", Type: 1 })
    expect(screen.getByText("leadSponsor")).toBeInTheDocument()
    expect(screen.getByText("Ada Pond")).toBeInTheDocument()
  })

  it("leave out the name of the conference committee a bill came from", () => {
    show(REPORT, [{ Id: "BXL1", Name: "Bo Lake", Type: 1 }])
    expect(screen.queryByText("Pond Safety")).not.toBeInTheDocument()
    expect(screen.queryByText("leadSponsor")).not.toBeInTheDocument()
    expect(screen.getByText("Bo Lake")).toBeInTheDocument()
  })

  it("are left out where that leaves nobody", () => {
    expect(show(REPORT).container).toBeEmptyDOMElement()
  })
})
