import { countsOf, PartialTestimony } from "./backfillTestimonyCounts"

const input = (
  position: PartialTestimony["position"],
  cosignOfId?: string
): PartialTestimony => ({ court: 194, billId: "H1", position, cosignOfId })

describe("countsOf", () => {
  it("counts testimony and cosigns apart, each by position", () => {
    expect(
      countsOf([
        input("endorse"),
        input("oppose"),
        input("endorse", "t-1"),
        input("endorse", "t-1")
      ])
    ).toEqual({
      testimonyCount: 2,
      endorseCount: 1,
      neutralCount: 0,
      opposeCount: 1,
      cosignCount: 2,
      cosignEndorseCount: 2,
      cosignNeutralCount: 0,
      cosignOpposeCount: 0
    })
  })

  it("gives a bill nobody has cosigned on no count of cosigns", () => {
    expect(countsOf([input("neutral")])).toEqual({
      testimonyCount: 1,
      endorseCount: 0,
      neutralCount: 1,
      opposeCount: 0
    })
  })

  it("sets the count back to none where every cosign is gone", () => {
    expect(countsOf([], true)).toMatchObject({
      testimonyCount: 0,
      cosignCount: 0
    })
  })
})
