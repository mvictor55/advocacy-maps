import billStatus from "../../public/locales/en/billStatus.json"
import { allAlike, BillFate, fateOf, fatesOf } from "./fates"

// The real wording, as the pages read it.
const t = (key: string, vars: Record<string, unknown> = {}) => {
  const said = key
    .replace("billStatus:", "")
    .split(".")
    .reduce((o: any, part) => o[part], billStatus)
  return (said as string).replace(/{{(\w+)}}/g, (_, name) => String(vars[name]))
}
const all = (bills: BillFate[], over = false) => fatesOf(t, "en", bills, over)
const one = (bill: BillFate, over = false) => fateOf(t, "en", bill, over)

const fate = (id: string, more: Partial<BillFate> = {}): BillFate => ({
  id,
  stage: "hearing",
  end: null,
  went: [],
  ...more
})
const study = (id: string) => fate(id, { end: "study" })
const became = (id: string, ...to: string[]) =>
  fate(id, { went: to.map(to => ({ how: "replaced" as const, to })) })

describe("one bill's status", () => {
  it("is how far it got, how it was set aside, or where it went", () => {
    expect(one(fate("S1", { stage: "reported" }))).toBe(
      "Advanced by a committee"
    )
    expect(one(study("S1"))).toBe("Sent to study")
    expect(one(became("H80", "H4746"))).toBe("Became H.4746")
    expect(one(fate("S36", { went: [{ how: "attached", to: "S43" }] }))).toBe(
      "Attached to S.43"
    )
  })
})

describe("the status of a proposal's bills, in a line", () => {
  it("says what happened to each, the furthest along first", () => {
    expect(all([study("H1744"), fate("S1196", { stage: "reported" })])).toBe(
      "S.1196 advanced · H.1744 sent to study"
    )
    expect(all([became("H80", "H4746"), became("S33", "S2516")])).toBe(
      "H.80 became H.4746 · S.33 became S.2516"
    )
  })

  it("says it once where every bill fared alike", () => {
    expect(all([study("H1"), study("S1")])).toBe(
      "Both bills were sent to study"
    )
    expect(all([study("H1"), study("H2"), study("S1")])).toBe(
      "All 3 bills were sent to study"
    )
    expect(
      all([fate("H1", { end: "adverse" }), fate("S1", { end: "adverse" })])
    ).toBe("A committee recommended against both bills")
    expect(all([became("H1", "H9"), became("S1", "H9")])).toBe(
      "Both bills became H.9"
    )
    // Replaced alike, but by two different bills.
    expect(allAlike([became("H1", "H9"), became("S1", "S9")])).toBe(false)
  })

  it("names together those that fared alike, among others that did not", () => {
    expect(all([study("H1"), study("H2"), fate("S1", { stage: "law" })])).toBe(
      "S.1 became law · H.1 and H.2 sent to study"
    )
  })

  it("is the bill's own where there is one, and nothing where there is none", () => {
    expect(all([study("H1")])).toBe("Sent to study")
    expect(all([])).toBe("")
  })

  it("does not call a bill of a session long over undecided yet", () => {
    expect(all([fate("H1"), fate("S1")])).toBe(
      "Both bills were heard in committee, with no decision yet"
    )
    expect(all([fate("H1"), fate("S1")], true)).toBe(
      "Both bills were heard in committee and never decided"
    )
    expect(all([fate("H1"), study("S1")], true)).toBe(
      "H.1 never decided · S.1 sent to study"
    )
  })
})
