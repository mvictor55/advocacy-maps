import { apartOf, Check, Decided } from "./decided"

const check = (bills: Check["bills"], answer: Check["answer"]): Check => ({
  bills,
  answer,
  why: "The first is for six months, the second for three.",
  on: "2027-02-01"
})
const decided = (bills: Decided["bills"], same: boolean): Decided => ({
  court: 195,
  bills,
  same,
  who: "ada-pond",
  on: "2027-02-03",
  why: "Read both."
})

describe("apartOf", () => {
  it("takes out what AI finds different, and nothing it is unsure of", () => {
    const apart = apartOf(195, [
      check(["H1", "S1"], "different"),
      check(["H2", "S2"], "unsure"),
      check(["H3", "S3"], "same")
    ])
    expect(apart).toEqual([
      expect.objectContaining({
        bills: ["H1", "S1"],
        by: "ai",
        checked: false,
        who: null
      })
    ])
  })

  it("has a person's answer above AI's, either way", () => {
    const checks = [
      check(["H1", "S1"], "different"),
      check(["H2", "S2"], "unsure")
    ]
    const apart = apartOf(195, checks, [
      decided(["S1", "H1"], true),
      decided(["H2", "S2"], false)
    ])
    expect(apart).toEqual([
      expect.objectContaining({
        bills: ["H2", "S2"],
        by: "person",
        checked: true,
        who: "ada-pond"
      })
    ])
    // Another session's numbers are other bills.
    expect(
      apartOf(196, checks.slice(1), [decided(["H2", "S2"], false)])
    ).toEqual([])
  })
})
