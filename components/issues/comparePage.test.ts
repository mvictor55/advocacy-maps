/** @jest-environment node */
const mockFlags = { issuePages: true }
jest.mock("components/featureFlags", () => ({ flags: () => mockFlags }))
jest.mock("next-i18next/serverSideTranslations", () => ({
  serverSideTranslations: async () => ({})
}))
// The page is only loaded here, never drawn.
jest.mock("../page", () => ({ createPage: () => () => null }))
jest.mock("./IssueBetaBanner", () => ({ IssueBetaBanner: () => null }))
jest.mock("./TextCompare", () => ({ TextCompare: () => null }))
const mockLoadCompareAt = jest.fn()
jest.mock("./loadCompare", () => ({
  loadCompareAt: (...args: unknown[]) => mockLoadCompareAt(...args)
}))

import { getServerSideProps } from "../../pages/issues/[court]/[id]/[hearing]/[thread]/compare"

const path = { court: "194", id: "housing", hearing: "5419", thread: "S1022" }
const open = (query: Record<string, string>) =>
  getServerSideProps({
    query,
    locale: "en",
    res: { setHeader: jest.fn() }
  } as any)
const toProposal = {
  redirect: {
    destination: "/issues/194/housing/5419/S1022",
    permanent: false
  }
}

beforeEach(() => {
  mockLoadCompareAt.mockReset()
  mockFlags.issuePages = true
})

describe("a proposal's compare page", () => {
  it("sends an address without its two bills to the proposal's page", async () => {
    expect(await open(path)).toEqual(toProposal)
    expect(await open({ ...path, from: "S1022" })).toEqual(toProposal)
    expect(await open({ ...path, to: "S2720" })).toEqual(toProposal)
    // A bill number that is not one says no more than none.
    expect(await open({ ...path, from: "S1022", to: "the-next" })).toEqual(
      toProposal
    )
    expect(mockLoadCompareAt).not.toHaveBeenCalled()
  })

  it("compares the two bills an address names", async () => {
    mockLoadCompareAt.mockResolvedValue({ thread: "S1022" })
    expect(await open({ ...path, from: "S1022", to: "S2720" })).toEqual({
      props: { thread: "S1022" }
    })
    expect(mockLoadCompareAt).toHaveBeenCalledWith(
      194,
      "housing",
      "5419",
      "S1022",
      "S1022",
      "S2720"
    )
  })

  it("keeps the part's name in the address back to the proposal", async () => {
    expect(await open({ ...path, hearing: "other" })).toEqual({
      redirect: {
        destination: "/issues/194/housing/other/S1022",
        permanent: false
      }
    })
  })

  it("is not found where the two bills are not the proposal's to compare", async () => {
    mockLoadCompareAt.mockResolvedValue(null)
    expect(await open({ ...path, from: "S1022", to: "H1" })).toEqual({
      notFound: true
    })
  })

  it("is not found where the address names no proposal, or the pages are off", async () => {
    expect(await open({ ...path, hearing: "soon" })).toEqual({ notFound: true })
    expect(await open({ ...path, thread: "compare" })).toEqual({
      notFound: true
    })
    mockFlags.issuePages = false
    expect(await open(path)).toEqual({ notFound: true })
  })
})
