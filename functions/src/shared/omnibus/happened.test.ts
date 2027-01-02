import { differsFrom } from "./happened"
import type { Carried } from "./types"

const match = (bill: string, differs: string): Carried => ({
  bill,
  version: "S9",
  sections: [["1", "2"]],
  of: 1,
  differs,
  values: []
})
const carrier = {
  versions: [{ bill: "S9", branch: "Senate" as const, compared: "2027-01-02" }],
  final: null
}

describe("how a carrier's text differs from a proposal's bills", () => {
  it("says once what several of them share", () => {
    const [{ says }] = differsFrom(
      carrier,
      [
        match("H1", "S.9 allows $25,000 a year. H.1 said $10,000."),
        match("H2", "S.9 allows $25,000 a year. H.2 said $5,000."),
        match("H3", "S.9 allows $25,000 a year."),
        match("H4", "S.9 starts in 2028. H.4 said 2026."),
        match("H5", "")
      ],
      ["H1", "H2", "H3", "H4", "H5"]
    )
    expect(says).toEqual([
      "S.9 allows $25,000 a year. H.1 said $10,000. H.2 said $5,000.",
      "S.9 starts in 2028. H.4 said 2026."
    ])
  })
})
