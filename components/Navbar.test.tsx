import "@testing-library/jest-dom"
import { act, fireEvent, render, screen } from "@testing-library/react"

import { MainNavbar } from "./Navbar"

jest.mock("next/router", () => ({
  useRouter: () => ({ pathname: "/bills", asPath: "/bills", query: {} })
}))
jest.mock("next-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))
jest.mock("./auth", () => ({
  useAuth: () => ({ authenticated: false, user: null }),
  SignInWithButton: () => null,
  signOutAndRedirectToHome: jest.fn()
}))
jest.mock("./db", () => ({ useProfile: () => ({ profile: undefined }) }))

// Every flag off, as in production, except where a test turns one on.
let mockFlags: { legislators?: boolean; committeePages?: boolean }
jest.mock("./featureFlags", () => ({ flags: () => mockFlags }))

// A phone (the hamburger menu) or a wider screen (the bar).
let mockPhone: boolean
jest.mock("usehooks-ts", () => ({
  ...jest.requireActual("usehooks-ts"),
  useMediaQuery: () => mockPhone
}))

// How far the bar's links run past the bar, as the bar measures itself.
let overflow: number
const scrollWidth = Object.getOwnPropertyDescriptor(
  Element.prototype,
  "scrollWidth"
)

beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  Object.defineProperty(Element.prototype, "scrollWidth", {
    configurable: true,
    get() {
      return this.clientWidth + overflow
    }
  })
})

afterAll(() => {
  if (scrollWidth)
    Object.defineProperty(Element.prototype, "scrollWidth", scrollWidth)
})

beforeEach(() => {
  mockFlags = {}
  mockPhone = false
  overflow = 0
})

const legislators = () =>
  screen.queryAllByRole("link", { name: "navigation.legislators" })

// Opens Browse More and lets the menu settle into place.
const openBrowseMore = () =>
  act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "more" }))
  })

describe("the menu's Legislators entry", () => {
  it("is not there while the legislators page is off", async () => {
    // On the bar, with room for every link.
    const bar = render(<MainNavbar />)
    expect(legislators()).toHaveLength(0)
    bar.unmount()

    // In Browse More, without room.
    overflow = 400
    const folded = render(<MainNavbar />)
    await openBrowseMore()
    expect(
      screen.getByRole("link", { name: "navigation.testimony" })
    ).toBeInTheDocument()
    expect(legislators()).toHaveLength(0)
    folded.unmount()

    // In the phone's menu.
    mockPhone = true
    render(<MainNavbar />)
    expect(
      screen.getByRole("link", { name: "navigation.bills" })
    ).toBeInTheDocument()
    expect(legislators()).toHaveLength(0)
  })

  it("is on the bar where the page is on and there is room", () => {
    mockFlags = { legislators: true }
    render(<MainNavbar />)

    expect(legislators()).toHaveLength(1)
    expect(legislators()[0]).toHaveAttribute("href", "/legislators")
  })

  it("is in Browse More where the bar has no room for it", async () => {
    mockFlags = { legislators: true }
    overflow = 400
    render(<MainNavbar />)

    expect(legislators()).toHaveLength(0)
    await openBrowseMore()
    expect(legislators()).toHaveLength(1)
    expect(legislators()[0]).toHaveAttribute("href", "/legislators")
  })

  it("is in the phone's menu", () => {
    mockFlags = { legislators: true }
    mockPhone = true
    render(<MainNavbar />)

    expect(legislators()).toHaveLength(1)
    expect(legislators()[0]).toHaveAttribute("href", "/legislators")
  })
})

describe("the menu's Committees entry", () => {
  const committees = () =>
    screen.queryAllByRole("link", { name: "navigation.committees" })

  it("is not there while the committee pages are off", async () => {
    const bar = render(<MainNavbar />)
    expect(screen.queryByRole("button", { name: "more" })).toBeNull()
    bar.unmount()

    overflow = 400
    const folded = render(<MainNavbar />)
    await openBrowseMore()
    expect(committees()).toHaveLength(0)
    folded.unmount()

    mockPhone = true
    render(<MainNavbar />)
    expect(committees()).toHaveLength(0)
  })

  it("is in Browse More, never on the bar", async () => {
    mockFlags = { committeePages: true, legislators: true }
    const roomy = render(<MainNavbar />)
    expect(committees()).toHaveLength(0)
    await openBrowseMore()
    expect(committees()).toHaveLength(1)
    expect(committees()[0]).toHaveAttribute("href", "/committees")
    // On the bar already, so not in the menu as well.
    expect(legislators()).toHaveLength(1)
    roomy.unmount()

    overflow = 400
    render(<MainNavbar />)
    expect(committees()).toHaveLength(0)
    await openBrowseMore()
    expect(committees()).toHaveLength(1)
    expect(legislators()).toHaveLength(1)
  })

  it("is in the phone's menu", () => {
    mockFlags = { committeePages: true }
    mockPhone = true
    render(<MainNavbar />)
    expect(committees()).toHaveLength(1)
    expect(committees()[0]).toHaveAttribute("href", "/committees")
  })
})
