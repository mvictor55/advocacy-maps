import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import type { Bill, Profile } from "../db"
import { QuickInfo } from "./QuickInfo"

jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))
jest.mock("./hooks", () => ({
  usePublishCopy: () => ({ copy: (key: string) => key }),
  usePublishState: () => ({})
}))
window.matchMedia = jest.fn(() => ({
  matches: false,
  addEventListener: jest.fn(),
  removeEventListener: jest.fn()
})) as any

const show = (PrimarySponsor: object, Cosponsors: object[] = []) =>
  render(
    <QuickInfo
      bill={
        {
          id: "H1",
          court: 194,
          content: { Title: "An Act about ponds", PrimarySponsor, Cosponsors }
        } as unknown as Bill
      }
      profile={{} as Profile}
    />
  )
const REPORT = { Id: null, Name: "Pond Safety", Type: 2 }

describe("who sponsors the bill, beside the testimony form", () => {
  it("names the sponsor", () => {
    show({ Id: "AXP1", Name: "Ada Pond", Type: 1 })
    expect(screen.getByText("quickInfo.sponsoredBy")).toBeInTheDocument()
    expect(screen.getByText("Ada Pond")).toBeInTheDocument()
  })

  it("leaves out the name of the conference committee a bill came from", () => {
    show(REPORT, [{ Id: "BXL1", Name: "Bo Lake", Type: 1 }])
    expect(screen.queryByText("Pond Safety")).not.toBeInTheDocument()
    expect(screen.getByText("Bo Lake")).toBeInTheDocument()
  })

  it("says nothing of sponsors where that leaves nobody", () => {
    show(REPORT)
    expect(screen.queryByText("quickInfo.sponsoredBy")).not.toBeInTheDocument()
  })
})
