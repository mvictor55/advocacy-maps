import { differencesAmong, savedDifferences } from "./differences"
import differences from "./194/differences"
import { savedProposals } from "./saved"

const ends = { what: "Ends", says: { H1: "2026", H2: "2026", S1: "2027" } }
const fee = { what: "Fee", says: { H1: "$5", H2: "$9", S1: "$5" } }

describe("how the bills of a proposal differ", () => {
  it("leaves out what the bills it has now don't differ in", () => {
    expect(differencesAmong([ends, fee], ["H1", "S1"])).toEqual([
      { what: "Ends", says: { H1: "2026", S1: "2027" } }
    ])
    expect(differencesAmong([ends, fee], ["H1"])).toEqual([])
  })

  it("says nothing until the text of a bill that joined has been read", () => {
    expect(differencesAmong([ends], ["H1", "S1", "S9"])).toEqual([])
  })

  it("has none for a session that is not saved here", async () => {
    expect(await savedDifferences(195, ["H341", "S238"])).toEqual([])
  })
})

describe("those of the 2025-2026 session", () => {
  const says = async (...bills: string[]) =>
    (await savedDifferences(194, bills)).map(({ says }) =>
      bills.map(bill => says[bill])
    )

  it("has what a reader would care about", async () => {
    expect(await says("H341", "S238")).toEqual([
      ["December 15, 2027", "December 15, 2026"]
    ])
    expect(await says("H3535", "H3572")).toEqual([
      ["July 1, 2027", "July 1, 2029"]
    ])
    expect(await says("H1505", "H1536")).toEqual([
      ["At least six months", "At least three months"],
      ["Not mentioned", "Don't have to meet the time requirement"]
    ])
    expect((await says("H4378", "H5447")).join()).toMatch(/150%.*180%/)
  })

  it("has each proposal once, with all of its bills, and nothing they agree on", async () => {
    const { together } = await savedProposals(194)
    const seen = new Set<string>()
    for (const own of differences) {
      const [first] = Object.keys(own[0].says)
      const bills = together.get(first)!
      expect(seen).not.toContain(bills[0])
      seen.add(bills[0])
      // Run scripts/group-bills again, or take the bill out here, when this fails.
      expect(differencesAmong(own, bills)).toEqual(own)
    }
  })

  it("is short enough to read in a table", () => {
    for (const own of differences) {
      expect(own.length).toBeLessThanOrEqual(6)
      for (const { what, says } of own)
        for (const text of [what, ...Object.values(says)])
          expect(text.length).toBeLessThanOrEqual(130)
    }
  })
})
