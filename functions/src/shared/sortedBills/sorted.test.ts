import { readFileSync } from "fs"
import { join } from "path"
import { savedProposals } from "../proposals"
import {
  MANY,
  PERSON,
  mergePlaces,
  OTHER_PART,
  readIndex,
  sortedByNumber,
  sortedByTitle,
  SortedPlace,
  titleKey,
  titleMark
} from "."
import { ISSUE_COMMITTEES, subIssuesOf } from "../subIssues"
import { indexOf, listedCourts, readList, readLists, readToSort } from "./lists"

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
      {
        id: "H1",
        title: "An Act making appropriations",
        place: null,
        kind: MANY
      }
    ])
    expect(readList(PERSON, "H2 An Act on Ada Pond's sick leave")).toEqual([
      {
        id: "H2",
        title: "An Act on Ada Pond's sick leave",
        place: null,
        kind: PERSON
      }
    ])
  })

  it("reads which AI was unsure of, and which a person checked", () => {
    const [unsure, checked, both] = readList(
      "housing",
      `S1 1? An Act
       S1 2* An Act
       S1 other?* An Act`
    ).map(({ place }) => place)
    expect(unsure).toEqual({ issue: "housing", part: 1, unsure: true })
    expect(checked).toEqual({ issue: "housing", part: 2, checked: true })
    expect(both).toEqual({
      issue: "housing",
      part: OTHER_PART,
      unsure: true,
      checked: true
    })
  })

  it("refuses a line it can't read", () => {
    expect(() => readList("housing", "S993 5367*? An Act")).toThrow("S993")
    expect(() => readList("housing", "S993 zoning An Act")).toThrow("S993")
    expect(() => readList("housing", "S993 5367")).toThrow("S993 5367")
  })
})

describe("several lists of places as one", () => {
  const housing = { issue: "housing", part: 1 }
  const taxes = { issue: "taxes", part: 2 }
  const none = { issue: "schools", part: OTHER_PART }

  it("has each place once, checked where any list says so", () => {
    expect(
      mergePlaces<SortedPlace>([
        [housing, taxes],
        [{ ...housing, checked: true }]
      ])
    ).toEqual([{ ...housing, checked: true }, taxes])
  })

  it("has a bill that fits none only where nothing fits", () => {
    expect(mergePlaces([[none], [housing]])).toEqual([housing])
    expect(mergePlaces([[none], []])).toEqual([none])
  })
})

describe("what the site reads", () => {
  const bill = (
    id: string,
    title: string,
    part: number | null,
    kind: "many" | "one-person" = MANY
  ) => ({
    id,
    title,
    ...(part === null
      ? { place: null, kind }
      : { place: { issue: "housing", part } })
  })

  it("has each bill's place, and each title that is a guide to one", () => {
    const { numbers, titles } = indexOf([
      bill("H1", "An Act to prevent roof leaks", 1),
      bill("S1", "An Act preventing roof leaks", 1),
      bill("H2", "An Act relative to old attics", 1),
      bill("H3", "An Act relative to old attics", 2),
      bill("H4", "An Act making appropriations for roofs", null),
      bill("H5", "An Act on the sick leave of Ada Pond", null, PERSON)
    ])
    const text = (file: string) => file.split("`")[1]
    const byNumber = readIndex(text(numbers))
    expect(byNumber.places.get("S1")).toEqual([{ issue: "housing", part: 1 }])
    expect(byNumber.places.get("H4")).toBeUndefined()
    expect([...byNumber.many]).toEqual(["H4"])
    expect([...byNumber.person]).toEqual(["H5"])
    const byTitle = readIndex(text(titles)).places
    expect(byTitle.get(titleMark("An Act preventing roof leaks"))).toEqual([
      { issue: "housing", part: 1 }
    ])
    // Bills with different sub-issues, or many subjects: no guide.
    expect(byTitle.size).toBe(1)
  })

  it("has every sub-issue of a bill, and of those with its text", () => {
    const { numbers, titles } = indexOf(
      [
        bill("H1", "An Act to prevent roof leaks", 1),
        {
          ...bill("H1", "An Act to prevent roof leaks", 2),
          place: { issue: "taxes", part: 2, checked: true, unsure: true }
        },
        bill("S1", "An Act on the leaking of roofs", 3)
      ],
      () => ["H1", "S1"]
    )
    const text = (file: string) => file.split("`")[1]
    const all = [
      { issue: "housing", part: 1 },
      { issue: "taxes", part: 2, checked: true },
      { issue: "housing", part: 3 }
    ]
    const { places } = readIndex(text(numbers))
    for (const id of ["H1", "S1"])
      expect(places.get(id)).toEqual(expect.arrayContaining(all))
    // Nothing the site reads says AI was unsure.
    expect(numbers).not.toContain("?")
    expect(
      readIndex(text(titles)).places.get(
        titleMark("An Act to prevent roof leaks")
      )
    ).toHaveLength(3)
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
  const kinds: string[] = [MANY, PERSON]
  const keyOf = ({ place, kind }: (typeof bills)[number]) =>
    place ? `${place.issue} ${place.part}` : kind!
  const keysOf = new Map<string, string[]>()
  for (const bill of bills)
    keysOf.set(bill.id, [...(keysOf.get(bill.id) ?? []), keyOf(bill)])

  it("agree with the files the site reads (yarn index-sorted-bills)", async () => {
    const { together } = await savedProposals(court)
    const { numbers, titles } = indexOf(bills, id => together.get(id) ?? [id])
    const file = (name: string) =>
      readFileSync(join(__dirname, String(court), name), "utf8")
    expect(file("numbers.ts") === numbers).toBe(true)
    expect(file("titles.ts") === titles).toBe(true)
  })

  it("have each place of a bill once, and no place for one of a kind without them", () => {
    expect(
      [...keysOf].filter(
        ([, keys]) =>
          new Set(keys).size < keys.length ||
          (keys.length > 1 &&
            keys.some(
              key => kinds.includes(key) || key.endsWith(` ${OTHER_PART}`)
            ))
      )
    ).toEqual([])
  })

  it("have every bill there was to sort", () => {
    const all = readToSort(court)
    expect(all.length).toBeGreaterThan(0)
    expect(all.filter(id => !keysOf.has(id))).toEqual([])
  })

  it("leave out reports, which propose nothing", () => {
    const listed = new Set([...readToSort(court), ...bills.map(({ id }) => id)])
    expect(["S28", "S2994", "H5608"].filter(id => listed.has(id))).toEqual([])
  })

  it("put each in a part its issue has", () => {
    const known = new Set([
      ...kinds,
      ...Object.keys(ISSUE_COMMITTEES).flatMap(issue =>
        [OTHER_PART, ...subIssuesOf(issue).map(s => s.id)].map(
          part => `${issue} ${part}`
        )
      )
    ])
    expect(bills.filter(bill => !known.has(keyOf(bill)))).toEqual([])
  })

  it("keep bills of one title together", () => {
    const byTitle = new Map<string, Set<string>>()
    for (const { id, title } of bills) {
      const key = titleKey(title)
      if (key) byTitle.set(key, new Set([...(byTitle.get(key) ?? []), id]))
    }
    expect(
      [...byTitle.values()]
        .map(ids => [...ids])
        .filter(
          ids =>
            new Set(ids.map(id => keysOf.get(id)!.sort().join("|"))).size > 1 &&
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
