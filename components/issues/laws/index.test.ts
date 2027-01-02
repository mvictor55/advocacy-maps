import { readFileSync } from "fs"
import { join } from "path"
import { omnibusOf } from "../../../functions/src/shared/omnibus"
import { fileOfLaws } from "../../../scripts/bill-laws"
import inside from "./inside.json"
import { lawsOfBills, lawsOfInside, readLaws, titled } from "."

const SITE = "https://malegislature.gov/Laws"
const names = {
  chapters: { "62": "TAXATION OF INCOMES", "40A": "ZONING" },
  acts: { "2011 194": "AN ACT ESTABLISHING EXPANDED GAMING." },
  unlisted: ["62:99"]
}
const read = (changes: string[], repeals: string[] = []) =>
  readLaws(changes, repeals, names)

describe("the laws a bill would change", () => {
  it("groups sections by chapter, in order, and links to each", () => {
    const [zoning, taxes] = read(["GL 62:5D", "GL 62:5", "GL 40A:3", "GL 62:5"])
    expect(zoning.name).toBe("Zoning")
    expect(taxes).toMatchObject({
      of: "GL",
      chapter: "62",
      name: "Taxation of Incomes",
      href: `${SITE}/GeneralLaws/Chapter62`,
      isNew: false
    })
    expect(taxes.sections.map(({ number, href }) => [number, href])).toEqual([
      ["5", `${SITE}/GeneralLaws/Chapter62/Section5`],
      ["5D", `${SITE}/GeneralLaws/Chapter62/Section5D`]
    ])
  })

  it("links a new section, a range and one the site hasn't to the chapter only", () => {
    const [{ sections }] = read(["GL 62:5E (new)", "GL 62:7-9", "GL 62:99"])
    expect(sections).toEqual([
      { number: "5E", href: null, isNew: true, isRepealed: false },
      { number: "7–9", href: null, isNew: false, isRepealed: false },
      { number: "99", href: null, isNew: false, isRepealed: false }
    ])
  })

  it("has a new chapter with no link or name", () => {
    expect(read(["GL 93M (new)", "GL a new chapter"])).toEqual([
      expect.objectContaining({ chapter: "93M", href: null, isNew: true }),
      expect.objectContaining({ chapter: null, href: null, isNew: true })
    ])
  })

  it("has an act after the General Laws, with a link where the site has it", () => {
    const laws = read(["Acts 2011 194:92", "Acts 1978 494:12A", "GL 40A:3"])
    expect(laws.map(({ year, name, href }) => [year, name, href])).toEqual([
      [null, "Zoning", `${SITE}/GeneralLaws/Chapter40A`],
      ["1978", null, null],
      [
        "2011",
        "An Act Establishing Expanded Gaming",
        `${SITE}/SessionLaws/Acts/2011/Chapter194`
      ]
    ])
    expect(laws[2].sections).toEqual([
      { number: "92", href: null, isNew: false, isRepealed: false }
    ])
  })

  it("says what would be repealed", () => {
    const [law] = read(["GL 40A:3"], ["GL 40A:4"])
    expect(law.sections.map(({ isRepealed }) => isRepealed)).toEqual([
      false,
      true
    ])
    expect(read([], ["GL 62"])[0]).toMatchObject({
      isRepealed: true,
      sections: []
    })
  })

  it("leaves out an act of a year there can't be", () => {
    expect(read(["Acts 7192 239:1"])).toEqual([])
  })

  it("writes a name with few capitals", () => {
    expect(titled("STATE-OWNED LAND (THE COMMONS), ETC.")).toBe(
      "State-Owned Land (The Commons), Etc"
    )
  })
})

describe("the list of this session", () => {
  const tsv = readFileSync(
    join(__dirname, "../../../scripts/bill-laws/194.tsv"),
    "utf8"
  )

  it("is what scripts/bill-laws/194.tsv says", () => {
    expect(readFileSync(join(__dirname, "194.ts"), "utf8")).toBe(
      fileOfLaws(tsv)
    )
  })

  it("has a name for nearly every law that is on the site", async () => {
    const view = await lawsOfBills(194, ["S2002"])
    expect(view).toMatchObject({
      bill: "S2002",
      laws: [{ chapter: "62", name: "Taxation of Incomes" }]
    })
  })

  it("goes by the first of a proposal's bills that names any", async () => {
    expect((await lawsOfBills(194, ["H3", "S2002"]))?.bill).toBe("S2002")
    expect(await lawsOfBills(194, ["H3"])).toBeNull()
    expect(await lawsOfBills(150, ["H341"])).toBeNull()
  })

  it("has those of each proposal with a page of its own", async () => {
    const own = omnibusOf(194).inside.filter(({ page }) => page)
    expect(Object.keys(inside)).toEqual(own.map(({ key }) => key))
    const view = await lawsOfInside("housing-appeals-committee", ["S3228"])
    expect(view?.laws).toMatchObject([
      { chapter: "23B", sections: [{ number: "5A" }] }
    ])
    // Spending names no law.
    expect(
      await lawsOfInside("veterans-supportive-housing", ["H5576"])
    ).toBeNull()
  })
})
