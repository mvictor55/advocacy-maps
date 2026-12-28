/** The testimony search index is named after a hash of its filter's text, so
 * these tests pin what that filter is with bill cosigns off and on. */

const loadFilter = (billCosigns?: string) => {
  let filter: ((data: any) => boolean) | undefined
  const before = process.env.BILL_COSIGNS
  if (billCosigns === undefined) delete process.env.BILL_COSIGNS
  else process.env.BILL_COSIGNS = billCosigns
  jest.isolateModules(() => {
    jest.doMock("../firebase", () => ({
      db: { collectionGroup: jest.fn(() => ({})) },
      Timestamp: { fromMillis: (millis: number) => ({ millis }) },
      FieldValue: {}
    }))
    jest.doMock("../search", () => ({
      createSearchIndexer: (config: { filter: (data: any) => boolean }) => {
        filter = config.filter
        return {}
      }
    }))
    require("./search")
  })
  if (before === undefined) delete process.env.BILL_COSIGNS
  else process.env.BILL_COSIGNS = before
  if (!filter) throw new Error("The search config was not read")
  return filter
}

const cosign = { cosignOfId: "t-1", cosignOfAuthorUid: "author-1" }

describe("testimony search filter", () => {
  it("is unchanged while bill cosigns are off, so nothing is re-indexed", () => {
    for (const setting of [undefined, "off"]) {
      const filter = loadFilter(setting)
      expect(filter.toString().replace(/[\s()]/g, "")).toBe(
        "data=>!data.ballotQuestionId&&!data.conferenceId"
      )
      expect(filter({})).toBe(true)
      expect(filter({ conferenceId: "c-1" })).toBe(false)
      expect(filter({ ballotQuestionId: "25-14" })).toBe(false)
    }
  })

  it("leaves cosigns out once bill cosigns are on", () => {
    const filter = loadFilter("on")
    expect(filter({})).toBe(true)
    expect(filter(cosign)).toBe(false)
    expect(filter({ conferenceId: "c-1" })).toBe(false)
    expect(filter({ ballotQuestionId: "25-14" })).toBe(false)
  })
})
