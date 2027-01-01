import { readFileSync } from "fs"
import { join } from "path"
import {
  addProposals,
  numbersWith,
  readApart,
  readSaved,
  savedProposals,
  writeSaved
} from "."

const court = 194
const together = async (id: string) => [...(await numbersWith(court, id))]

/** The cases a person checked for the 2025-2026 session. */
describe("the proposals of the 2025-2026 session", () => {
  it.each([
    [["H80", "S33"]],
    [["H2810", "S1825"]],
    [["H1744", "S1196"]],
    [["H3758", "S2373"]],
    [["H666", "S335"]],
    // Other logistics: how long, by when, or how much.
    [["H1505", "H1536"]],
    [["H4378", "H5447"]],
    [["H341", "S238"]],
    [["H2454", "H4394", "H5127"]],
    // One adds or leaves something out.
    [["H3422", "S2114", "S2944"]],
    [["H705", "H748", "S359"]]
  ])("has %s as one", async ids => {
    for (const id of ids) expect(await together(id)).toEqual(ids)
  })

  it.each([
    // Two towns, or two people.
    [["H1097", "H1344"]],
    [["H3922", "H4145"]],
    [["H4186", "H5447"]],
    [["H4454", "H5707"]],
    // Other subjects, which a person told apart.
    [["H913", "H914"]],
    [["H5652", "H5653", "H5727", "H5728"]],
    // Other subjects, which AI told apart and a person checked.
    [["H4096", "H4097"]],
    [["H2826", "S1785"]],
    [["H4603", "H4752"]],
    [["H762", "H783"]],
    // One proposal from version to version.
    [["S2549", "S2561", "S2581", "S3315"]]
  ])("keeps %s apart", async ids => {
    const proposals = await Promise.all(ids.map(together))
    expect(new Set(proposals.map(own => own[0])).size).toBe(ids.length)
    for (const own of proposals)
      expect(ids.filter(id => own.includes(id))).toHaveLength(1)
  })

  it("has what was told apart as it is written in apart.txt", async () => {
    const lines = readFileSync(join(__dirname, "194/apart.txt"), "utf8")
    const { apart } = await savedProposals(court)
    expect(apart).toEqual(lines.split("\n").flatMap(l => readApart(l) ?? []))
    // Run yarn group-bills when this fails.
    for (const { bills } of apart)
      expect(await together(bills[0])).not.toContain(bills[1])
  })

  it("has each pair AI was unsure of in one proposal", async () => {
    const lines = readFileSync(join(__dirname, "194/unsure.txt"), "utf8")
    for (const { bills } of lines.split("\n").flatMap(l => readApart(l) ?? []))
      expect(await together(bills[0])).toContain(bills[1])
  })

  it("lists each bill once", async () => {
    const { together } = await savedProposals(court)
    for (const [id, own] of together) {
      expect(own).toContain(id)
      expect(own.length).toBeGreaterThan(1)
      for (const other of own) expect(together.get(other)).toBe(own)
    }
  })
})

it("takes a bill on no list for a proposal by itself", async () => {
  expect(await together("H99999")).toEqual(["H99999"])
})

it("leaves a later session's bills with what is stored on them", async () => {
  const bill = { id: "H1", proposal: ["H1", "S2"] }
  await addProposals(195, [bill])
  expect(bill.proposal).toEqual(["H1", "S2"])
})

describe("readApart", () => {
  it("reads who decided, and whether a person has", () => {
    expect(
      readApart("H1 S2 | person: alex | 2026-12-31 | One says six months.")
    ).toEqual({
      bills: ["H1", "S2"],
      by: "person",
      checked: true,
      who: "alex",
      on: "2026-12-31",
      why: "One says six months."
    })
    expect(readApart("H1 S2 | ai | 2026-12-31 | Why.")).toMatchObject({
      by: "ai",
      checked: false,
      who: null
    })
    expect(
      readApart("H1 S2 | ai, checked: alex | 2026-12-31 | Why.")
    ).toMatchObject({ by: "ai", checked: true, who: "alex" })
  })

  it("passes over notes, and refuses a slip of the hand", () => {
    expect(readApart("# a note")).toBeNull()
    expect(readApart("")).toBeNull()
    for (const line of [
      "H1 | person: alex | 2026-12-31 | Why.",
      "H1 S2 | person | 2026-12-31 | Why.",
      "H1 S2 | person: alex | yesterday | Why.",
      "H1 S2 | person: alex | 2026-12-31 |"
    ])
      expect(() => readApart(line)).toThrow()
  })
})

it("reads back what it writes", () => {
  const line = "H1 H3 | person: alex | 2026-12-31 | Why."
  const file = writeSaved([["H1", "S1"], ["H3"]], ["# a note", line])
  const text = JSON.parse(/export default (.*)/.exec(file)![1])
  const { together, apart } = readSaved(text)
  expect([...together]).toEqual([
    ["H1", ["H1", "S1"]],
    ["S1", ["H1", "S1"]]
  ])
  expect(apart).toHaveLength(1)
})
