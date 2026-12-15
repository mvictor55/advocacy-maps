import { remaining, resetCounts, take, visitorOf } from "./limits"

const limits = { perVisitor: 2, total: 3 }

beforeEach(resetCounts)

describe("ask limits", () => {
  it("gives each visitor their own count", () => {
    expect(take("a", limits)).toBe(true)
    expect(take("a", limits)).toBe(true)
    expect(take("a", limits)).toBe(false)
    expect(remaining("a", limits)).toBe(0)
    expect(remaining("b", limits)).toBe(2)
  })

  it("stops everyone once the day's total is used", () => {
    take("a", limits)
    take("a", limits)
    take("b", limits)
    expect(remaining("c", limits)).toBe(0)
    expect(take("c", limits)).toBe(false)
  })

  it("counts nothing for a question it turns away", () => {
    take("a", limits)
    take("a", limits)
    take("a", limits)
    // Two counted for "a", so one of the day's three is still free.
    expect(take("b", limits)).toBe(true)
    expect(take("b", limits)).toBe(false)
  })

  it("knows a visitor by a fingerprint, not the address", () => {
    const print = visitorOf("203.0.113.7")
    expect(print).toMatch(/^[0-9a-f]{32}$/)
    expect(print).not.toContain("203")
    expect(visitorOf("203.0.113.7")).toBe(print)
    expect(visitorOf("203.0.113.8")).not.toBe(print)
  })
})
