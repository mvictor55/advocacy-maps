import { renderHook } from "@testing-library/react"
import {
  isCosign,
  isWordlessCosign,
  listedOnBill,
  problemOf,
  useBillCosignsFlag
} from "./helpers"

let mockRouter: { query: Record<string, string> } | null = null
jest.mock("next/compat/router", () => ({ useRouter: () => mockRouter }))

describe("cosign helpers", () => {
  const own = { content: "My own words." }
  const noted = { cosignOfId: "t-1", content: "I agree." }
  const wordless = { cosignOfId: "t-1", content: "" }

  it("tells a cosign from testimony of one's own", () => {
    expect(isCosign(own)).toBe(false)
    expect(isCosign(noted)).toBe(true)
    expect(isCosign({ cosignOfId: null })).toBe(false)
  })

  it("counts a cosign as wordless only when it has no note", () => {
    expect(isWordlessCosign(wordless)).toBe(true)
    expect(isWordlessCosign({ cosignOfId: "t-1", content: "   " })).toBe(true)
    expect(isWordlessCosign({ cosignOfId: "t-1" })).toBe(true)
    expect(isWordlessCosign(noted)).toBe(false)
    expect(isWordlessCosign(own)).toBe(false)
  })

  it("lists everything on a bill but cosigns with no note", () => {
    expect([own, noted, wordless].filter(listedOnBill)).toEqual([own, noted])
  })

  it("words the server's refusals for the reader", () => {
    expect(problemOf({ details: { refusal: "cosignParentGone" } })).toBe(
      "parentGone"
    )
    expect(problemOf({ details: { refusal: "oneInputPerTarget" } })).toBe(
      "alreadyTestified"
    )
    expect(problemOf(new Error("anything else"))).toBe("generic")
    expect(problemOf(undefined)).toBe("generic")
  })
})

describe("useBillCosignsFlag", () => {
  afterEach(() => {
    mockRouter = null
  })

  it("is off in tests, as in production, with or without a router", () => {
    expect(renderHook(() => useBillCosignsFlag()).result.current).toBe(false)
    mockRouter = { query: {} }
    expect(renderHook(() => useBillCosignsFlag()).result.current).toBe(false)
  })

  it("follows the address, as other flags do", () => {
    mockRouter = { query: { billCosigns: "enabled" } }
    expect(renderHook(() => useBillCosignsFlag()).result.current).toBe(true)
    mockRouter = { query: { billCosigns: "disabled" } }
    expect(renderHook(() => useBillCosignsFlag()).result.current).toBe(false)
  })
})
