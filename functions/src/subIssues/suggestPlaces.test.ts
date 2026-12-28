import { OTHER_PART } from "../shared"
import { suggestPlaces } from "./suggestPlaces"

const RENT = 1
const ZONING = 2

const last = [
  ["H1", RENT, "ANN", "An Act relative to pets in rental housing"],
  ["H2", ZONING, "ANN", "An Act relative to accessory apartments"],
  ["H3", ZONING, "BEN", "An Act relative to pets on farms"],
  ["H4", OTHER_PART, "ANN", "An Act relative to vacation cottages"],
  ["H5", RENT, "BEN", "An Act relative to broker fees"]
].map(([id, part, sponsor, title]) => ({
  id: String(id),
  part: Number(part),
  sponsor: String(sponsor),
  title: String(title)
}))

const suggest = (
  title: string,
  sponsor?: string,
  over: Partial<Parameters<typeof suggestPlaces>[1]> = {}
) =>
  suggestPlaces([{ id: "H100", title, sponsor }], {
    last,
    placed: new Map(),
    hearings: [],
    ...over
  }).get("H100")!

describe("suggestPlaces", () => {
  it("points to the same sponsor's bill with a title like it", () => {
    expect(suggest("An Act allowing pets in rentals", "ANN")).toEqual([
      {
        part: RENT,
        because: { sponsorsBill: "H1", title: last[0].title }
      }
    ])
  })

  it("says nothing on the words every title has, or without a sponsor", () => {
    expect(suggest("An Act relative to snow", "ANN")).toEqual([])
    expect(suggest("An Act allowing pets in rentals")).toEqual([])
  })

  it("never suggests the part for bills that fit none", () => {
    expect(suggest("An Act relative to vacation cottages", "ANN")).toEqual([])
  })

  describe("by the hearing it is on", () => {
    const at = (parts: number[]) => ({
      placed: new Map(parts.map((part, i) => [`H${200 + i}`, part])),
      hearings: [
        {
          eventId: 9,
          bills: [
            { id: "H100" },
            { id: "H999" },
            ...parts.map((_, i) => ({ id: `H${200 + i}` }))
          ]
        }
      ]
    })

    it("points to the part most of its sorted bills are in", () => {
      expect(
        suggest("Resolve", undefined, at([ZONING, ZONING, ZONING, RENT]))
      ).toEqual([{ part: ZONING, because: { hearing: 9, there: 3, of: 4 } }])
    })

    it("says nothing where the hearing is mixed, or few of it are sorted", () => {
      expect(
        suggest("Resolve", undefined, at([ZONING, ZONING, RENT, RENT]))
      ).toEqual([])
      expect(suggest("Resolve", undefined, at([ZONING, ZONING]))).toEqual([])
      const other = [OTHER_PART, OTHER_PART, OTHER_PART, RENT]
      expect(suggest("Resolve", undefined, at(other))).toEqual([])
    })
  })
})
