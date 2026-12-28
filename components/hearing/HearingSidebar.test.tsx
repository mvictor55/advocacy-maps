import "@testing-library/jest-dom"
import { fireEvent, render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { HearingSidebar } from "./HearingSidebar"

const mockFlags = { legislators: true, livePagePolish: false }
jest.mock("../featureFlags", () => ({ useFlags: () => mockFlags }))

jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))
jest.mock("../firebase", () => ({ firestore: {} }))
// The portrait and the two lines beside it, without the rest of the shared
// components.
jest.mock("../shared", () => ({
  LabeledIcon: ({
    mainText,
    subText
  }: {
    mainText: ReactNode
    subText: ReactNode
  }) => (
    <div>
      <span>{mainText}</span>
      {subText}
    </div>
  )
}))

// The committee as MAPLE holds it: its chairs by code, and its members'
// names. The Senate chair is not on the list, as when a seat has changed
// hands and the session's list has not caught up.
const COMMITTEE = {
  content: {
    HouseChairperson: { MemberCode: "RQA1" },
    SenateChairperson: { MemberCode: "LMW0" }
  },
  members: [
    { id: "RQA1", name: "Rowan Q. Alder" },
    { id: "TBE1", name: "Tamsin B. Elm" }
  ]
}
jest.mock("firebase/firestore", () => ({
  doc: (_db: unknown, path: string) => path,
  getDoc: jest.fn(async (path: string) => ({
    data: () =>
      path === "generalCourts/194/committees/J99"
        ? COMMITTEE
        : path.startsWith("generalCourts/194/members/")
        ? { content: { Branch: "House" } }
        : undefined
  }))
}))

const sidebar = (
  <HearingSidebar
    activeVideo={0}
    billsInAgenda={null}
    committeeCode="J99"
    generalCourtNumber="194"
    hearingDate={null}
    transcripts={null}
  />
)

const linkOf = (name: string) => screen.getByText(name).closest("a")

describe("the names of a hearing's committee", () => {
  it("open MAPLE's own pages where the legislator pages are on", async () => {
    mockFlags.legislators = true
    render(sidebar)

    expect(await screen.findByText("Rowan Q. Alder")).toBeInTheDocument()
    expect(linkOf("Rowan Q. Alder")).toHaveAttribute(
      "href",
      "/legislators/194/RQA1"
    )
    expect(linkOf("Rowan Q. Alder")).not.toHaveAttribute("target")

    fireEvent.click(screen.getByText("see_all"))
    expect(await screen.findByText("Tamsin B. Elm")).toBeInTheDocument()
    expect(linkOf("Tamsin B. Elm")).toHaveAttribute(
      "href",
      "/legislators/194/TBE1"
    )
  })

  it("open the Legislature's page for a chair MAPLE has no page for", async () => {
    mockFlags.legislators = true
    const { container } = render(sidebar)
    await screen.findByText("Rowan Q. Alder")

    // Not on the committee's list of members, so no name to print either.
    const chair = container.querySelector('a[href$="/LMW0"]')
    expect(chair).toHaveAttribute(
      "href",
      "https://malegislature.gov/Legislators/Profile/LMW0"
    )
  })

  it("open the Legislature's pages, as today, where they are off", async () => {
    mockFlags.legislators = false
    render(sidebar)

    expect(await screen.findByText("Rowan Q. Alder")).toBeInTheDocument()
    expect(linkOf("Rowan Q. Alder")).toHaveAttribute(
      "href",
      "https://malegislature.gov/Legislators/Profile/RQA1"
    )
    expect(linkOf("Rowan Q. Alder")).toHaveAttribute("target", "_blank")

    fireEvent.click(screen.getByText("see_all"))
    expect(await screen.findByText("Tamsin B. Elm")).toBeInTheDocument()
    expect(linkOf("Tamsin B. Elm")).toHaveAttribute(
      "href",
      "https://malegislature.gov/Legislators/Profile/TBE1"
    )
  })
})
