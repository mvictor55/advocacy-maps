import { CHUNKS, fetchAhead } from "./ahead"

// The pieces themselves reach the search server and the database; only
// which of them a step names is read here.
jest.mock("./IssuePicker", () => ({}))
jest.mock("./HomeLookup", () => ({}))
jest.mock("./HearingBills", () => ({}))
jest.mock("./BillPicker", () => ({}))
jest.mock("./LocalBills", () => ({}))
jest.mock("./HearingVoices", () => ({}))

/** A piece whose code arrives when the test says so. */
const piece = () => {
  let arrive = () => {}
  let fail = () => {}
  const load = jest.fn(
    () =>
      new Promise<void>((resolve, reject) => {
        arrive = resolve
        fail = () => reject(new Error("offline"))
      })
  )
  return { load, arrive: () => arrive(), fail: () => fail() }
}

/** Lets what waits on a piece's arrival go on. */
const settle = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve()
}

describe("fetchAhead", () => {
  beforeEach(() => jest.useFakeTimers())
  afterEach(() => {
    jest.useRealTimers()
    delete (window as any).requestIdleCallback
    delete (window as any).cancelIdleCallback
  })

  it("names the steps whose pieces load on demand", () => {
    expect(Object.keys(CHUNKS)).toEqual(["topic", "home", "bill"])
  })

  it("leaves the page alone at first, then asks for the nearest step's pieces together", async () => {
    const home = piece()
    const bills = piece()
    const search = piece()
    fetchAhead(["home", "bill"], {
      home: [home.load],
      bill: [bills.load, search.load]
    })
    expect(home.load).not.toHaveBeenCalled()
    jest.runOnlyPendingTimers()
    expect(home.load).toHaveBeenCalledTimes(1)
    // The step after waits its turn.
    expect(bills.load).not.toHaveBeenCalled()
    home.arrive()
    await settle()
    expect(bills.load).toHaveBeenCalledTimes(1)
    expect(search.load).toHaveBeenCalledTimes(1)
  })

  it("asks for nothing for a step with no pieces of its own", async () => {
    const bills = piece()
    fetchAhead(["process", "bill"], { bill: [bills.load] })
    jest.runOnlyPendingTimers()
    await settle()
    expect(bills.load).toHaveBeenCalledTimes(1)
  })

  it("goes on to the next step when a piece does not arrive", async () => {
    const home = piece()
    const bills = piece()
    fetchAhead(["home", "bill"], { home: [home.load], bill: [bills.load] })
    jest.runOnlyPendingTimers()
    home.fail()
    await settle()
    expect(bills.load).toHaveBeenCalledTimes(1)
  })

  it("stops when the person moves on before it has started, or between steps", async () => {
    const home = piece()
    const bills = piece()
    const chunks = { home: [home.load], bill: [bills.load] }
    fetchAhead(["home", "bill"], chunks)()
    jest.runOnlyPendingTimers()
    expect(home.load).not.toHaveBeenCalled()

    const stop = fetchAhead(["home", "bill"], chunks)
    jest.runOnlyPendingTimers()
    expect(home.load).toHaveBeenCalledTimes(1)
    stop()
    home.arrive()
    await settle()
    expect(bills.load).not.toHaveBeenCalled()
  })

  it("waits for the browser to say it is idle, where it can", () => {
    let whenIdle: () => void = () => {}
    const requestIdleCallback = jest.fn((callback: () => void) => {
      whenIdle = callback
      return 7
    })
    const cancelIdleCallback = jest.fn()
    Object.assign(window, { requestIdleCallback, cancelIdleCallback })
    const home = piece()
    const stop = fetchAhead(["home"], { home: [home.load] })
    jest.runOnlyPendingTimers()
    expect(home.load).not.toHaveBeenCalled()
    whenIdle()
    expect(home.load).toHaveBeenCalledTimes(1)
    stop()
    expect(cancelIdleCallback).toHaveBeenCalledWith(7)
  })
})
