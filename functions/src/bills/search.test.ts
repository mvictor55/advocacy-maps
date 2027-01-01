import { Bill } from "./types"

/** The search config of bills, as the indexer is given it. */
const config = (() => {
  let given: any
  jest.isolateModules(() => {
    jest.doMock("../firebase", () => ({
      db: { collectionGroup: jest.fn(() => ({})) },
      Timestamp: require("firebase-admin/firestore").Timestamp,
      FieldValue: {}
    }))
    jest.doMock("../search", () => ({
      createSearchIndexer: (config: unknown) => {
        given = config
        return {}
      }
    }))
    require("./search")
  })
  return given as {
    schema: { fields: { name: string }[] }
    convertVersion: string
    convert: (data: unknown) => Record<string, unknown>
  }
})()

const bill = (court: number, fields: Partial<Bill> = {}) => ({
  id: "H1",
  court,
  content: {
    Title: "An Act about roofs",
    Pinslip: null,
    PrimarySponsor: null,
    Cosponsors: []
  },
  ...fields
})

describe("a bill's sponsor in the search index", () => {
  const sponsor = (PrimarySponsor: object) => {
    const { content, ...rest } = bill(194)
    return config.convert({ ...rest, content: { ...content, PrimarySponsor } })
      .primarySponsor
  }

  it("is who filed it, and nobody for a conference committee's report", () => {
    expect(sponsor({ Id: "AXP1", Name: "Ada Pond", Type: 1 })).toBe("Ada Pond")
    expect(sponsor({ Id: "J14", Name: "Housing", Type: 2 })).toBe("Housing")
    expect(sponsor({ Id: null, Name: "Auditor", Type: 4 })).toBe("Auditor")
    expect(
      sponsor({ Id: null, Name: "Cannabis Laws", Type: 2 })
    ).toBeUndefined()
  })
})

describe("a bill's issues in the search index", () => {
  it("are its topics, issues and parts, by key", () => {
    const { issues } = config.convert(
      bill(194, {
        issuePlaces: [
          { issue: "transportation", part: 5187 },
          { issue: "insurance", part: 5187 }
        ]
      })
    )
    expect(issues).toEqual([
      "housing",
      "housing/transportation",
      "housing/transportation/5187",
      "work",
      "work/insurance",
      "work/insurance/5187"
    ])
  })

  it('are "none" for a bill in no issue, and nothing for one not looked at', () => {
    expect(config.convert(bill(194, { issuePlaces: [] })).issues).toEqual([
      "none"
    ])
    // An optional field: left out of what is sent, not sent empty.
    expect(config.convert(bill(194)).issues).toBeUndefined()
    expect(config.convert(bill(193)).issues).toBeUndefined()
  })

  it("go by what is stored, whatever the session", () => {
    const places = [{ issue: "taxes", part: 4626 }]
    expect(config.convert(bill(193, { issuePlaces: places })).issues).toEqual([
      "work",
      "work/taxes",
      "work/taxes/4626"
    ])
  })

  it("can be filtered by, beside the older topic tags", () => {
    expect(config.schema.fields).toEqual(
      expect.arrayContaining([
        { name: "topics.lvl1", type: "string[]", facet: true, optional: true },
        { name: "issues", type: "string[]", facet: true, optional: true }
      ])
    )
    expect(
      config.convert(
        bill(193, { topics: [{ category: "Taxation", topic: "Sales tax" }] })
      )
    ).toMatchObject({ "topics.lvl1": ["Taxation > Sales tax"] })
  })

  it("build the index again when an issue is moved or added", () => {
    expect(config.convertVersion).toContain("housing/transportation")
  })
})
