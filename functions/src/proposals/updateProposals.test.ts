import { changedProposals, StoredText } from "./updateProposals"

jest.mock("../firebase", () => ({ db: {} }))

const words = (from: number, count: number) =>
  Array.from({ length: count }, (_, i) => `word${from + i}`).join(" ")

const bill = (
  id: string,
  text: string,
  proposal: string[] | null = null
): StoredText => ({ id, text, proposal })

describe("changedProposals", () => {
  it("gives each bill of a new proposal all of its numbers", () => {
    expect(
      changedProposals([
        bill("S5", words(0, 100)),
        bill("H9", `${words(0, 98)} other words`),
        bill("H2", words(500, 100))
      ])
    ).toEqual(
      new Map([
        ["S5", ["H9", "S5"]],
        ["H9", ["H9", "S5"]]
      ])
    )
  })

  it("writes nothing that has not changed", () => {
    const both = ["H9", "S5"]
    expect(
      changedProposals([
        bill("S5", words(0, 100), both),
        bill("H9", words(0, 100), both),
        bill("H2", words(500, 100))
      ]).size
    ).toBe(0)
  })

  it("clears a bill that is by itself now", () => {
    expect(changedProposals([bill("S5", words(0, 100), ["H9", "S5"])])).toEqual(
      new Map([["S5", null]])
    )
  })
})
