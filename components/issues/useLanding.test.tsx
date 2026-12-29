import { cleanup, fireEvent, render } from "@testing-library/react"

let useLanding: () => void
function Page() {
  useLanding()
  return (
    <main>
      <p id="above" />
      <div id="proposals" />
    </main>
  )
}

const scroll = jest.fn()
let grow: () => void
const disconnect = jest.fn()

const watched = jest.fn()

beforeEach(() => {
  // It lands once for each opening of the site, so each test opens it anew.
  // The page's React has to be the hook's.
  const react = jest.requireActual("react")
  jest.isolateModules(() => {
    jest.doMock("react", () => react)
    useLanding = require("./useLanding").useLanding
  })
  watched.mockClear()
  jest.useFakeTimers()
  scroll.mockClear()
  disconnect.mockClear()
  Element.prototype.scrollIntoView = scroll
  window.location.hash = "#proposals"
  global.ResizeObserver = class {
    constructor(changed: () => void) {
      grow = () => disconnect.mock.calls.length === 0 && changed()
    }
    observe = watched
    unobserve = jest.fn()
    disconnect = disconnect
  } as unknown as typeof ResizeObserver
})
afterEach(() => {
  cleanup()
  jest.useRealTimers()
})

it("goes to the part the address names, for the first page opened and no other", () => {
  const page = render(<Page />)
  expect(scroll).toHaveBeenCalledTimes(1)
  expect(scroll.mock.instances[0]).toHaveProperty("id", "proposals")
  // The reader clicks through to another.
  fireEvent.pointerDown(document.body)
  page.unmount()
  render(<Page />)
  expect(scroll).toHaveBeenCalledTimes(1)
})

it("goes again where the site draws the page twice as it opens", () => {
  render(<Page />).unmount()
  render(<Page />)
  expect(scroll).toHaveBeenCalledTimes(2)
})

it("comes back to it as the page above it changes height", () => {
  render(<Page />)
  expect(watched).toHaveBeenCalledWith(document.getElementById("above"))
  grow()
  grow()
  expect(scroll).toHaveBeenCalledTimes(3)
})

it.each(["wheel", "touchStart", "pointerDown", "keyDown"] as const)(
  "leaves the page to the reader after %s",
  move => {
    render(<Page />)
    fireEvent[move](document.body)
    grow()
    expect(scroll).toHaveBeenCalledTimes(1)
  }
)

it("stops once the page has had its time to load", () => {
  render(<Page />)
  jest.advanceTimersByTime(20_000)
  grow()
  expect(scroll).toHaveBeenCalledTimes(1)
})

it("does nothing where the address names no part", () => {
  window.location.hash = ""
  render(<Page />)
  expect(scroll).not.toHaveBeenCalled()
})
