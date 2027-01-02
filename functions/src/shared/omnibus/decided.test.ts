import { Answer, decide, Pair } from "./decided"

const pair = (section: string): Pair => ({
  bill: "H1",
  section,
  version: "H4761",
  other: `5${section}`,
  of: 3,
  values: [["July 1, 2028", "July 1, 2027"]],
  asks: true
})
const said = (
  section: string,
  answer: Answer["answer"],
  more: Partial<Answer> = {}
): Answer => ({ ...pair(section), answer, why: "", differs: "", ...more })

it("keeps what AI says makes the change, with what differs said once", () => {
  const { carried, ruledOut, unseen } = decide(
    [pair("1"), pair("2")],
    [
      said("1", "yes", { differs: "It starts later." }),
      said("2", "yes", { differs: "It starts later." })
    ]
  )
  expect(carried).toEqual([
    {
      bill: "H1",
      version: "H4761",
      sections: [
        ["1", "51"],
        ["2", "52"]
      ],
      of: 3,
      differs: "It starts later.",
      values: [["July 1, 2028", "July 1, 2027"]],
      byAi: true
    }
  ])
  expect([ruledOut, unseen]).toEqual([[], []])
})

it("leaves out the values that AI's words give already", () => {
  const { carried } = decide(
    [pair("1")],
    [
      said("1", "yes", {
        differs: "H.4761 says July 1, 2028. H.1 said July 1, 2027."
      })
    ]
  )
  expect(carried[0].values).toEqual([])
})

it("counts no match where AI said no, was unsure or hasn't judged it", () => {
  const { carried, ruledOut, unseen } = decide(
    [pair("1"), pair("2"), pair("3")],
    [said("1", "no", { why: "Another fund." }), said("2", "unsure")]
  )
  expect(carried).toEqual([])
  expect(ruledOut).toEqual([
    expect.objectContaining({
      section: "1",
      by: "ai",
      unsure: false,
      why: "Another fund."
    }),
    expect.objectContaining({ section: "2", by: "ai", unsure: true })
  ])
  expect(unseen).toEqual([pair("3")])
})

describe("a match that the rule settles", () => {
  const settled = { ...pair("1"), asks: false }

  it("needs no answer from AI, and isn't put down to it", () => {
    const { carried, unseen } = decide([settled], [])
    expect(carried).toHaveLength(1)
    expect(carried[0]).not.toHaveProperty("byAi")
    expect(unseen).toEqual([])
  })

  it("isn't ruled out by AI, and keeps what it said of the differences", () => {
    const { carried, ruledOut } = decide(
      [settled],
      [said("1", "no", { differs: "It starts later." })]
    )
    expect(carried[0].differs).toBe("It starts later.")
    expect(ruledOut).toEqual([])
  })

  it("is ruled out by a person", () => {
    const { carried } = decide(
      [settled],
      [],
      [
        {
          bill: "H1",
          version: "H4761",
          holds: false,
          by: "someone",
          on: "2027-01-08",
          why: "Another fund."
        }
      ]
    )
    expect(carried).toEqual([])
  })
})

it("takes out what a person ruled out, whatever AI said", () => {
  const check = {
    bill: "H1",
    version: "H4761",
    by: "someone",
    on: "2027-01-08"
  }
  const no = decide(
    [pair("1")],
    [said("1", "yes")],
    [{ ...check, holds: false, why: "Another fund." }]
  )
  expect(no.carried).toEqual([])
  expect(no.ruledOut[0]).toMatchObject({ by: "person", why: "Another fund." })
  // A person's yes can't make a match of what AI ruled out.
  const yes = decide(
    [pair("1")],
    [said("1", "no")],
    [{ ...check, holds: true, why: "" }]
  )
  expect(yes.carried).toEqual([])
})
