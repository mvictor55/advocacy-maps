import { Timestamp } from "../firebase"
import { carriesOver } from "./cosign"
import { cosignTally } from "./cosignTally"

const at = (millis: number) => Timestamp.fromMillis(millis)
const position = "endorse" as const

describe("cosignTally", () => {
  it("tallies no cosigns as zero, with no last cosign", () => {
    expect(cosignTally([])).toEqual({
      cosignCount: 0,
      cosignSenateDistrictCount: 0,
      cosignHouseDistrictCount: 0,
      lastCosignedAt: undefined
    })
  })

  it("counts distinct districts per chamber", () => {
    expect(
      cosignTally([
        {
          position,
          senatorDistrict: "First Essex",
          representativeDistrict: "3rd Essex",
          firstPublishedAt: at(1)
        },
        {
          position,
          senatorDistrict: "First Essex",
          representativeDistrict: "4th Essex",
          firstPublishedAt: at(2)
        }
      ])
    ).toMatchObject({
      cosignCount: 2,
      cosignSenateDistrictCount: 1,
      cosignHouseDistrictCount: 2
    })
  })

  it("counts a cosigner with no district toward the total only", () => {
    expect(
      cosignTally([
        { position, senatorDistrict: "First Essex", firstPublishedAt: at(1) },
        { position, firstPublishedAt: at(2) }
      ])
    ).toMatchObject({
      cosignCount: 2,
      cosignSenateDistrictCount: 1,
      cosignHouseDistrictCount: 0
    })
  })

  it("takes the latest first filing as the last cosign", () => {
    expect(
      cosignTally([
        { position, firstPublishedAt: at(2000) },
        { position, firstPublishedAt: at(3000) },
        { position, firstPublishedAt: at(1000) }
      ]).lastCosignedAt
    ).toEqual(at(3000))
  })

  describe("of testimony whose author changed sides", () => {
    // It supported the bill in versions 1 and 2, and opposes it from 3 on.
    const testimony = { cosignsFromVersion: 3 }
    const signed = (
      cosignOfVersion: number,
      position: "endorse" | "oppose"
    ) => ({
      position,
      cosignOfVersion,
      senatorDistrict: "First Essex",
      firstPublishedAt: at(cosignOfVersion)
    })

    it("starts at zero, and counts the earlier cosigns by what they signed", () => {
      expect(
        cosignTally(
          [signed(1, "endorse"), signed(2, "endorse"), signed(2, "endorse")],
          testimony
        )
      ).toEqual({
        cosignCount: 0,
        cosignSenateDistrictCount: 0,
        cosignHouseDistrictCount: 0,
        earlierCosigns: [{ position: "endorse", version: 2, count: 3 }]
      })
    })

    it("counts the cosigns of the new version", () => {
      expect(
        cosignTally(
          [signed(1, "endorse"), signed(3, "oppose"), signed(4, "oppose")],
          testimony
        )
      ).toMatchObject({
        cosignCount: 2,
        lastCosignedAt: at(4),
        earlierCosigns: [{ position: "endorse", version: 1, count: 1 }]
      })
    })

    it("does not count a cosign of the same side from before it left that side", () => {
      // Back to supporting the bill in version 5.
      expect(
        cosignTally([signed(2, "endorse"), signed(3, "oppose")], {
          cosignsFromVersion: 5
        })
      ).toMatchObject({
        cosignCount: 0,
        earlierCosigns: [
          { position: "oppose", version: 3, count: 1 },
          { position: "endorse", version: 2, count: 1 }
        ]
      })
    })
  })
})

describe("carriesOver", () => {
  it("keeps every cosign where the author has not changed sides", () => {
    expect(carriesOver({ cosignOfVersion: 1 }, {})).toBe(true)
    // A cosign on a conference names no version.
    expect(carriesOver({}, {})).toBe(true)
  })

  it("keeps only those of the side it is on now", () => {
    expect(carriesOver({ cosignOfVersion: 2 }, { cosignsFromVersion: 3 })).toBe(
      false
    )
    expect(carriesOver({ cosignOfVersion: 3 }, { cosignsFromVersion: 3 })).toBe(
      true
    )
  })
})
