import { existsSync, readdirSync } from "fs"
import { join } from "path"
import {
  homedBills,
  isSorted,
  OTHER_PART,
  readElsewhere,
  readSorted,
  SORTED,
  SortedBill,
  sortedBills
} from "."
import {
  homeOf,
  ISSUE_COMMITTEES,
  OWN_NUMBERS,
  SUB_ISSUES,
  subIssuesOf,
  titleKey
} from "../subIssues"

/** Every proposal MAPLE had for each file when its bills were sorted, by its
 * numbers: what must be in the file, and must not be split. */
const PROPOSALS: Record<string, () => Promise<{ default: string }>> = {
  "194/housing": () => import("./194/housing.proposals")
}

const proposalsOf = (text: string) =>
  text
    .split("\n")
    .map(line => line.trim())
    .filter(line => line && !line.startsWith("#"))
    .map(line => line.split(/\s+/))

describe("reading a file of sorted bills", () => {
  it("reads a bill to a line, and skips notes", () => {
    expect(
      readSorted(`
        # A note
        S993 5367 An Act accelerating housing production
        H1573 other An Act relative to rentals
      `)
    ).toEqual([
      {
        id: "S993",
        part: 5367,
        title: "An Act accelerating housing production"
      },
      { id: "H1573", part: OTHER_PART, title: "An Act relative to rentals" }
    ])
  })

  it("refuses a line it can't read", () => {
    expect(() => readSorted("S993 zoning An Act")).toThrow("S993 zoning")
    expect(() => readSorted("S993 5367")).toThrow("S993 5367")
  })

  it("has no bills for an issue that is not sorted", async () => {
    expect(isSorted(194, "taxes")).toBe(false)
    expect(isSorted(194, "constructor")).toBe(false)
    expect(await sortedBills(194, "taxes")).toEqual([])
    expect(await sortedBills(1, "housing")).toEqual([])
  })

  it("knows of every file there is", () => {
    const files = readdirSync(__dirname)
      .filter(name => /^\d+$/.test(name))
      .flatMap(court =>
        readdirSync(join(__dirname, court))
          .filter(name => !/\.proposals\.|^elsewhere\./.test(name))
          .map(name => `${court}/${name.replace(/\.ts$/, "")}`)
      )
    expect(files.sort()).toEqual(
      SORTED.map(({ court, issue }) => `${court}/${issue}`).sort()
    )
  })
})

describe.each(SORTED.map(s => [`${s.court}/${s.issue}`, s] as const))(
  "the sorted bills of %s",
  (file, { court, issue }) => {
    let bills: SortedBill[]
    let proposals: string[][]
    beforeAll(async () => {
      bills = await sortedBills(court, issue)
      proposals = proposalsOf((await PROPOSALS[file]()).default)
    })
    const partsOf = (ids: string[]) =>
      Array.from(
        new Set(bills.filter(b => ids.includes(b.id)).map(b => b.part))
      )

    it("has each bill in one place", () => {
      const ids = bills.map(b => b.id)
      expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
    })

    it("has every bill there was to sort", () => {
      expect(existsSync(join(__dirname, `${file}.proposals.ts`))).toBe(true)
      expect(proposals.length).toBeGreaterThan(0)
      const sorted = new Set(bills.map(b => b.id))
      expect(proposals.flat().filter(id => !sorted.has(id))).toEqual([])
    })

    it("puts each in a part the issue has", () => {
      const parts = [...subIssuesOf(issue).map(s => s.id), OTHER_PART]
      expect(bills.filter(b => !parts.includes(b.part))).toEqual([])
    })

    it("never splits a proposal", () => {
      expect(proposals.filter(ids => partsOf(ids).length > 1)).toEqual([])
    })

    it("keeps bills of one title together", () => {
      const byTitle = new Map<string, SortedBill[]>()
      for (const bill of bills) {
        const key = titleKey(bill.title)
        if (key) byTitle.set(key, [...(byTitle.get(key) ?? []), bill])
      }
      expect(
        [...byTitle.values()].filter(
          same => new Set(same.map(b => b.part)).size > 1
        )
      ).toEqual([])
    })

    it("says what each of the issue's parts covers", () => {
      expect(subIssuesOf(issue).filter(s => !s.covers)).toEqual([])
    })
  }
)

describe("the issue a bill belongs to", () => {
  it("reads a bill to a line, with its issue", () => {
    expect(readElsewhere("S2701 older-adults An Act to protect")).toEqual([
      { id: "S2701", issue: "older-adults", title: "An Act to protect" }
    ])
    expect(() => readElsewhere("S2701 5367 An Act")).toThrow("S2701 5367")
  })

  it("is one issue, by one line in the session's files", async () => {
    for (const court of new Set(SORTED.map(s => s.court))) {
      const bills = await homedBills(court)
      const ids = bills.map(b => b.id)
      expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
      expect(bills.filter(b => !(b.issue in ISSUE_COMMITTEES))).toEqual([])
      // One title is one issue's, as a later session's bills are told by it.
      const byTitle = new Map<string, Set<string>>()
      for (const { title, issue } of bills) {
        const key = titleKey(title)
        byTitle.set(key, (byTitle.get(key) ?? new Set()).add(issue))
      }
      expect([...byTitle].filter(([, issues]) => issues.size > 1)).toEqual([])
    }
  })

  it("is a file's own where the issue has one", async () => {
    // elsewhere.ts is for the issues with none.
    const sorted = new Set<string>()
    for (const { court, issue } of SORTED)
      for (const { id } of await sortedBills(court, issue))
        sorted.add(`${court} ${issue} ${id}`)
    for (const court of new Set(SORTED.map(s => s.court)))
      for (const { id, issue } of await homedBills(court))
        expect(isSorted(court, issue)).toBe(
          sorted.has(`${court} ${issue} ${id}`)
        )
  })

  it("is found by number, and by last session's title in the next", async () => {
    // A bill the revenue committee heard, and one the housing committee did.
    expect(await homeOf(194, { id: "H3166", title: "" })).toBe("housing")
    expect(await homeOf(194, { id: "S2701", title: "" })).toBe("older-adults")
    expect(await homeOf(194, { id: "H99999", title: "An Act" })).toBeNull()
    const [{ title }] = (await sortedBills(194, "housing")).filter(
      b => b.id === "H3166"
    )
    expect(await homeOf(195, { id: "H1", title })).toBe("housing")
    // Numbers begin again each session.
    expect(await homeOf(195, { id: "H3166", title: "Another" })).toBeNull()
  })
})

describe("a sub-issue's own number", () => {
  // The hearings Housing's first list kept the numbers of.
  const KEPT = [5474, 5304, 5419, 5197, 5367, 5240]

  it("can never be a hearing's", () => {
    for (const { id, from } of SUB_ISSUES)
      expect(from.includes(id) || KEPT.includes(id) || id >= OWN_NUMBERS).toBe(
        true
      )
  })
})
