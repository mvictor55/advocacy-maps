import { endingOf } from "./ending"

describe("how a bill that carries others ended", () => {
  const of = (...actions: string[]): [string, { actions: string[] }][] => [
    ["H4761", { actions }]
  ]

  it("is not decided before it is signed or its session ends", () => {
    const record = of("Reported by a committee of conference", "Enacted")
    expect(endingOf(record, false)).toEqual({ how: "undecided" })
    expect(endingOf(record, true)).toEqual({ how: "died" })
  })

  it("waits for the Governor, where it was sent up before the session ended", () => {
    const sent = of("Enacted and laid before the Governor")
    expect(endingOf(sent, true, false)).toEqual({ how: "undecided" })
    expect(endingOf(sent, true, true)).toEqual({ how: "died" })
    expect(endingOf(of("Enacted"), true, false)).toEqual({ how: "died" })
    const vetoed = of(
      "Laid before the Governor",
      "Governor returned to the House with veto"
    )
    expect(endingOf(vetoed, true, false)).toEqual({ how: "died" })
  })

  it("is a law, or a law with parts vetoed", () => {
    expect(
      endingOf(of("Signed by the Governor, Chapter 73 of the Acts of 2025"), true) // prettier-ignore
    ).toEqual({
      how: "law",
      bill: "H4761",
      act: "Chapter 73 of the Acts of 2025",
      date: null
    })
    expect(
      endingOf(
        of(
          "Signed (in part) by the Governor, Chapter 9 of the Acts of 2025",
          "Item 1595-6368 passed over veto - 130 YEAS to 25 NAYS"
        ),
        false
      )
    ).toMatchObject({ how: "inPart", act: "Chapter 9 of the Acts of 2025" })
  })
})
