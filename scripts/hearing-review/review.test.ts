import { readdirSync, readFileSync } from "fs"
import { join } from "path"
import { HearingLean, readCsv, reviewRows, toCsv } from "./review"

const proposal = (numbers: string, issue: string, part: number) => ({
  numbers: numbers.split(" "),
  under: [{ issue, part }] as any
})
const hearing = (id: number, billIds: string) => ({
  id,
  startsAt: id * 1000,
  billIds: billIds.split(" ")
})
const rent = ["H1 S1", "H2 S2", "H3", "H4"].map(n => proposal(n, "housing", 1))
const tax = proposal("H9 S9", "taxes", 1)

describe("the proposals to look at", () => {
  it("are those that stand apart where most of a hearing agree", () => {
    const leans: HearingLean<any, any>[] = []
    const rows = reviewRows([hearing(1, "H1 H2 H3 H4 H9")], [...rent, tax], {
      leans
    })
    expect(rows.map(r => r.proposal)).toEqual([tax])
    expect(leans[0]).toMatchObject({ sorted: 5, most: 4 })
  })

  it("count once at a hearing, however many of their numbers it heard", () => {
    // Four proposals, so too few, though eight bills.
    const few = [hearing(1, "H1 S1 H2 S2 H3 H9 S9")]
    expect(reviewRows(few, [...rent, tax])).toEqual([])
  })

  it("have one row for two hearings, the earlier first", () => {
    const rows = reviewRows(
      [hearing(2, "H1 H2 H3 H4 S9"), hearing(1, "H1 H2 H3 H4 H9")],
      [...rent, tax]
    )
    expect(rows).toHaveLength(1)
    expect(rows[0].at.map(a => a.hearing.id)).toEqual([1, 2])
  })

  it("don't include one with a second sub-issue that the rest have", () => {
    const both = { ...tax, under: [...tax.under, ...rent[0].under] }
    expect(reviewRows([hearing(1, "H1 H2 H3 H4 H9")], [...rent, both])).toEqual(
      []
    )
  })

  it("leave out a hearing that leans less than 70 percent one way", () => {
    const more = [tax, proposal("H10", "taxes", 2)]
    const mixed = [hearing(1, "H1 H2 H3 H4 H9 H10")]
    expect(reviewRows(mixed, [...rent, ...more])).toEqual([])
  })

  it("never take a hearing to lean to Other", () => {
    const other = ["H1", "H2", "H3", "H4"].map(n => proposal(n, "housing", 0))
    expect(reviewRows([hearing(1, "H1 H2 H3 H4 H9")], [...other, tax])).toEqual(
      []
    )
  })
})

it("reads back the file it writes", () => {
  const rows = [{ A: 'Said "yes", twice', B: "" }]
  expect(readCsv(toCsv(rows))).toEqual(rows)
})

describe("the rules on file", () => {
  const folder = join(__dirname, "rules")
  const doc = readFileSync(
    join(__dirname, "../../docs/sorting-rules.md"),
    "utf8"
  ).replace(/\s+/g, " ")
  it.each(readdirSync(folder))("in %s are words of the document", name => {
    const rows = readCsv(readFileSync(join(folder, name), "utf8"))
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.filter(row => !doc.includes(row.Rule))).toEqual([])
    expect(new Set(rows.map(row => row.Bill)).size).toBe(rows.length)
  })
})
