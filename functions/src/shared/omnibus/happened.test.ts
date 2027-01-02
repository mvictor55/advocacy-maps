import type { BillRecord } from "./ending"
import { readCarrier } from "./ending"
import { happenedTo, isChecked, sharesOf } from "./happened"
import type { Carried, Carrier } from "./types"

const carrier = (final: string | null = null): Carrier => ({
  court: 194,
  key: "budget",
  name: "the supplemental budget",
  versions: [
    { bill: "H100", branch: "House", compared: "2025-10-20" },
    { bill: "S200", branch: "Senate", compared: "2025-10-28" }
  ],
  final: final ? { bill: final, compared: "2025-11-18" } : null,
  readFor: null
})
const inText = (
  version: string,
  found: number,
  more: Partial<Carried> = {}
): Carried => ({
  bill: "H1",
  version,
  sections: Array.from({ length: found }, (_, i) => [`${i}`, `${i}`] as const),
  of: 4,
  differs: "",
  values: [],
  ...more
})
/** A record by lines: "2025-10-15 House: Passed to be engrossed". */
const record = (...lines: string[]): BillRecord => ({
  dates: lines.map(line => line.slice(0, 10)),
  branches: lines.map(line => line.slice(11, line.indexOf(":"))),
  actions: lines.map(line => line.slice(line.indexOf(":") + 2))
})
const HOUSE = [
  "2025-10-14 House: Reported",
  "2025-10-15 House: Passed to be engrossed - 150 YEAS to 2 NAYS"
]
const SENATE = "2025-10-23 Senate: Passed to be engrossed - 38 YEAS to 0 NAYS"
const LAW = record(
  "2025-11-17 House: Conference committee report",
  "2025-11-25 Executive: Signed by the Governor, Chapter 73 of the Acts of 2025"
)

const told = (
  carried: Carried[],
  records: Record<string, BillRecord>,
  { final = null as string | null, over = false } = {}
) => {
  const bill = carrier(final)
  return happenedTo(
    sharesOf(bill, carried, ["H1", "S1"]),
    bill,
    readCarrier(bill, new Map(Object.entries(records)), over)
  )
}

it("says nothing of a proposal that no text has", () => {
  expect(told([], { H100: record(...HOUSE) })).toBeNull()
  expect(told([inText("H100", 4, { bill: "H9" })], {})).toBeNull()
})

it("goes by how far the versions that have it got", () => {
  const posted = { H100: record(HOUSE[0]) }
  const house = { H100: record(...HOUSE) }
  const both = { H100: record(...HOUSE, SENATE) }
  expect(told([inText("H100", 4)], posted)?.how).toBe("posted")
  expect(told([inText("H100", 4)], house)?.how).toBe("passedHouse")
  // The Senate passed its own text, which hasn't got it.
  expect(told([inText("H100", 4)], both)?.how).toBe("passedHouse")
  expect(told([inText("S200", 4)], both)?.how).toBe("passedSenate")
  expect(told([inText("S200", 4)], house)?.how).toBe("posted")
  expect(told([inText("H100", 4), inText("S200", 2)], both)).toMatchObject({
    how: "passedBoth",
    share: { found: 4, of: 4 }
  })
})

it("says it is law only where the final text has it", () => {
  const records = { H100: record(...HOUSE, SENATE), H300: LAW }
  expect(
    told([inText("H100", 4), inText("H300", 3)], records, { final: "H300" })
  ).toMatchObject({
    how: "law",
    share: { version: "H300", found: 3, of: 4 },
    date: "2025-11-25",
    act: "Chapter 73 of the Acts of 2025"
  })
  expect(told([inText("H100", 4)], records, { final: "H300" })).toMatchObject({
    how: "leftOut",
    share: { version: "H100" }
  })
  // Nobody has compared what became law.
  expect(told([inText("H100", 4)], records)?.how).toBe("unread")
})

it("says it is agreed before the Governor signs, and died with the session", () => {
  const records = {
    H100: record(...HOUSE, SENATE),
    H300: record("2025-11-17 House: Conference committee report")
  }
  const all = [inText("H100", 4), inText("H300", 4)]
  expect(told(all, records, { final: "H300" })?.how).toBe("agreed")
  expect(told(all, records, { final: "H300", over: true })?.how).toBe("died")
})

it("counts by the bill that has the most of its own there", () => {
  const [share] = sharesOf(
    carrier(),
    [
      inText("H100", 4, { bill: "S1", differs: "It starts later." }),
      inText("H100", 4),
      inText("H100", 1, { bill: "S1", of: 1, differs: "It starts later." })
    ],
    ["H1", "S1"]
  )
  expect(share).toMatchObject({ bill: "H1", found: 4, of: 4, differs: "" })
})

it("is checked where a person said yes to every match it goes by", () => {
  const shares = sharesOf(
    carrier(),
    [inText("H100", 4), inText("S200", 4)],
    ["H1"]
  )
  const check = (version: string, holds = true) => ({
    bill: "H1",
    version,
    holds,
    by: "someone",
    on: "2027-01-08",
    why: ""
  })
  expect(isChecked(shares, [check("H100")])).toBe(false)
  expect(isChecked(shares, [check("H100"), check("S200")])).toBe(true)
  expect(isChecked(shares, [check("H100"), check("S200", false)])).toBe(false)
})
