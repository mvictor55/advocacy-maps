import { readFileSync } from "fs"
import { join } from "path"
import {
  MANY,
  OTHER_PART,
  readIndex,
  sortedByNumber,
  sortedByTitle,
  titleKey,
  titleMark
} from "."
import { ISSUE_COMMITTEES, subIssuesOf } from "../subIssues"
import {
  indexOf,
  listedCourts,
  readList,
  readLists,
  readProposals
} from "./lists"

describe("reading a list of sorted bills", () => {
  it("reads a bill to a line, and skips notes", () => {
    expect(
      readList(
        "housing",
        `
        # A note
        S993 5367 An Act accelerating housing production
        H1573 other An Act relative to rentals
      `
      )
    ).toEqual([
      {
        id: "S993",
        title: "An Act accelerating housing production",
        place: { issue: "housing", part: 5367 }
      },
      {
        id: "H1573",
        title: "An Act relative to rentals",
        place: { issue: "housing", part: OTHER_PART }
      }
    ])
    expect(readList(MANY, "H1 An Act making appropriations")).toEqual([
      { id: "H1", title: "An Act making appropriations", place: null }
    ])
  })

  it("refuses a line it can't read", () => {
    expect(() => readList("housing", "S993 zoning An Act")).toThrow("S993")
    expect(() => readList("housing", "S993 5367")).toThrow("S993 5367")
  })
})

describe("what the site reads", () => {
  const bill = (id: string, title: string, part: number | null) => ({
    id,
    title,
    place: part === null ? null : { issue: "housing", part }
  })

  it("has each bill's place, and each title that is a guide to one", () => {
    const { numbers, titles } = indexOf([
      bill("H1", "An Act to prevent roof leaks", 1),
      bill("S1", "An Act preventing roof leaks", 1),
      bill("H2", "An Act relative to old attics", 1),
      bill("H3", "An Act relative to old attics", 2),
      bill("H4", "An Act making appropriations for roofs", null)
    ])
    const text = (file: string) => file.split("`")[1]
    const byNumber = readIndex(text(numbers))
    expect(byNumber.places.get("S1")).toEqual({ issue: "housing", part: 1 })
    expect(byNumber.places.get("H4")).toBeUndefined()
    expect([...byNumber.many]).toEqual(["H4"])
    const byTitle = readIndex(text(titles)).places
    expect(byTitle.get(titleMark("An Act preventing roof leaks"))?.part).toBe(1)
    // Two homes, or many subjects: no guide.
    expect(byTitle.size).toBe(1)
  })

  it("has nothing for a session nobody has sorted", async () => {
    expect((await sortedByNumber(1)).places.size).toBe(0)
    expect((await sortedByTitle(1)).places.size).toBe(0)
  })
})

/** Titles whose bills are not one bill filed twice: each does a different
 * thing, and is where that belongs. One of the numbers of each is here. */
const DIFFERENT = new Set([
  "H1137",
  "H1282",
  "H1845",
  "H3806",
  "H4003",
  "H4005",
  "H4014",
  "H4251",
  "H5131",
  "H5157",
  "H5331",
  "S322"
])

describe.each(listedCourts())("the lists of session %s", court => {
  const bills = readLists(court)
  const proposals = readProposals(court)
  const keyOf = new Map(
    bills.map(({ id, place }) => [
      id,
      place ? `${place.issue} ${place.part}` : MANY
    ])
  )

  it("agree with the files the site reads (yarn index-sorted-bills)", () => {
    const { numbers, titles } = indexOf(bills)
    const file = (name: string) =>
      readFileSync(join(__dirname, String(court), name), "utf8")
    expect(file("numbers.ts") === numbers).toBe(true)
    expect(file("titles.ts") === titles).toBe(true)
  })

  it("have each bill in one place", () => {
    expect(keyOf.size).toBe(bills.length)
  })

  it("have every bill there was to sort, and split no proposal", () => {
    expect(proposals.length).toBeGreaterThan(0)
    expect(proposals.flat().filter(id => !keyOf.has(id))).toEqual([])
    expect(
      proposals.filter(ids => new Set(ids.map(id => keyOf.get(id))).size > 1)
    ).toEqual([])
  })

  it("put each in a part its issue has", () => {
    const known = new Set(
      Object.keys(ISSUE_COMMITTEES).flatMap(issue =>
        [OTHER_PART, ...subIssuesOf(issue).map(s => s.id)].map(
          part => `${issue} ${part}`
        )
      )
    )
    expect(
      bills.filter(({ id }) => ![...known, MANY].includes(keyOf.get(id)!))
    ).toEqual([])
  })

  it("keep bills of one title together", () => {
    const byTitle = new Map<string, string[]>()
    for (const { id, title } of bills) {
      const key = titleKey(title)
      if (key) byTitle.set(key, [...(byTitle.get(key) ?? []), id])
    }
    expect(
      [...byTitle.values()].filter(
        ids =>
          new Set(ids.map(id => keyOf.get(id))).size > 1 &&
          !ids.some(id => DIFFERENT.has(id))
      )
    ).toEqual([])
  })

  it("have no two titles with one mark", () => {
    const keys = new Map<string, Set<string>>()
    for (const { title } of bills) {
      const mark = titleMark(title)
      if (mark)
        keys.set(mark, (keys.get(mark) ?? new Set()).add(titleKey(title)))
    }
    expect([...keys.values()].filter(same => same.size > 1)).toEqual([])
  })
})
