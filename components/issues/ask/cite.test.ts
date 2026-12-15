import { splitCitations } from "./cite"

describe("splitCitations", () => {
  it("cuts an answer at each bill it cites", () => {
    expect(
      splitCitations("The Senate bill advanced [S.857], and [H.1386] did not.")
    ).toEqual([
      { text: "The Senate bill advanced " },
      { text: "S.857", bill: "S857" },
      { text: ", and " },
      { text: "H.1386", bill: "H1386" },
      { text: " did not." }
    ])
  })

  it("leaves other brackets as text", () => {
    expect(splitCitations("See [the hearing] and [B].")).toEqual([
      { text: "See [the hearing] and [B]." }
    ])
    expect(splitCitations("")).toEqual([])
  })
})
