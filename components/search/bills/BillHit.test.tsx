import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import type { ComponentProps } from "react"
import { BillHit } from "./BillHit"
import { countsIn } from "./counts"

jest.mock("components/featureFlags", () => ({
  useFlags: () => ({ livePagePolish: false })
}))
jest.mock("next-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: { count?: number }) =>
      options?.count === undefined ? key : `${key}:${options.count}`
  })
}))
jest.mock("react-instantsearch", () => ({
  Highlight: () => null,
  Snippet: () => null
}))

type BillResult = ComponentProps<typeof BillHit>["hit"]
const hit = (over: object = {}) =>
  ({
    objectID: "194-H1234",
    number: "H1234",
    title: "An Act",
    court: 194,
    testimonyCount: 3,
    endorseCount: 2,
    opposeCount: 1,
    neutralCount: 0,
    cosponsors: [],
    cosponsorCount: 0,
    ...over
  } as unknown as BillResult)

describe("countsIn", () => {
  it("takes the co-signs off the count the index adds them to", () => {
    expect(countsIn({ testimonyCount: 10, cosignCount: 7 })).toEqual({
      testimony: 3,
      cosigns: 7
    })
  })

  it("reads an index with no count of co-signs as having none", () => {
    expect(countsIn({ testimonyCount: 3 })).toEqual({
      testimony: 3,
      cosigns: 0
    })
  })
})

describe("a bill among the search results", () => {
  it("names its sponsor and counts who signed on", () => {
    const { rerender } = render(
      <BillHit hit={hit({ primarySponsor: "Ada Pond", cosponsorCount: 2 })} />
    )
    expect(
      screen.getByText("sponsor: Ada Pond bill.and_others:2")
    ).toBeInTheDocument()
    // With no sponsor it says who signed on, and nothing where nobody did.
    rerender(<BillHit hit={hit({ cosponsorCount: 2 })} />)
    expect(screen.getByText("bill.cosponsor_count:2")).toBeInTheDocument()
    rerender(<BillHit hit={hit()} />)
    expect(screen.queryByText(/ponsor/)).not.toBeInTheDocument()
  })

  it("names its co-signs beside the testimony by position", () => {
    render(<BillHit hit={hit({ testimonyCount: 10, cosignCount: 7 })} />)
    expect(screen.getByText("bill.cosign_count:7")).toBeInTheDocument()
  })

  it("says nothing of co-signs where there are none", () => {
    render(<BillHit hit={hit()} />)
    expect(screen.queryByText(/cosign_count/)).not.toBeInTheDocument()
  })
})
