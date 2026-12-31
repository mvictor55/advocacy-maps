import type { ThreadBill } from "../lineage"
import { followVersions, nextToRead, readVersions } from "./versions"
import { recorded } from "./versions.fixture"

const now = Date.UTC(2026, 11, 31)
const versions = readVersions(recorded(), { now })

/** What came of a bill, in a word: "advanced", "study", "S2549 (replaced)". */
const cameOf = (id: string) => {
  const { end, went, stage } = versions.statusOf(id)
  return (
    end ??
    (went.length > 0
      ? went.map(({ to, how }) => `${to} (${how})`).join(", ")
      : stage)
  )
}

describe("where each bill went", () => {
  it.each([
    ["H666", "H4745 (replaced)"],
    ["S335", "S2549 (replaced)"],
    ["S2581", "S3315 (replaced)"],
    ["H80", "H4746 (replaced)"],
    ["S33", "S2516 (replaced)"],
    ["S36", "S43 (attached)"],
    ["S39", "S49 (attached)"],
    ["S47", "S2515 (replaced)"],
    ["S2373", "S3168 (replaced)"],
    // The same text as S2373, and nobody has decided on it.
    ["H3758", "hearing"],
    ["H1744", "study"],
    ["S1196", "reported"]
  ])("%s: %s", (id, came) => expect(cameOf(id)).toBe(came))

  it("quotes the last thing done to a bill", () => {
    expect(versions.statusOf("S1196").latest).toEqual({
      action:
        "Bill reported favorably by committee and referred to the committee on Senate Ways and Means",
      date: "2026-03-09"
    })
    expect(versions.statusOf("H1744").latest).toEqual({
      action: "Accompanied a study order, see H5281 (under House Rule 27)",
      date: "2026-03-26"
    })
  })
})

describe("the newest version of an idea", () => {
  it("follows phones in schools to its last version, in both chambers", () => {
    expect(versions.newestOf("H666")).toEqual(["H4745", "S3315"])
    expect(versions.newestOf("S2549")).toEqual(["S3315"])
    expect(versions.newestOf("S3315")).toEqual(["S3315"])
    expect(versions.earlierOf("S3315").slice(0, 3)).toEqual([
      "S2581",
      "S2561",
      "S2549"
    ])
    expect(versions.earlierOf("S3315")).toContain("H666")
    expect(versions.earlierOf("H4745")).toContain("H666")
  })

  it("puts an original that went two ways under both", () => {
    expect(versions.newestOf("S33")).toEqual(["H4746", "S2516"])
    expect(versions.beforeOf("H4746")).toEqual([
      "H78",
      "H80",
      "H86",
      "H96",
      "H103",
      "H104"
    ])
    // S.29 and S.45 have one text.
    expect(versions.beforeOf("S2516")).toEqual(["H80", "H104"])
    expect(versions.movesInto("S2516").map(({ from }) => from)).toEqual([
      "S29",
      "S33",
      "S45"
    ])
  })

  it("has one that is partly decided under what its other bill became", () => {
    expect(versions.newestOf("H3758")).toEqual(["S3168"])
    expect(versions.beforeOf("S3168")).toEqual(["H3758", "S2347", "S2432"])
  })

  it("leaves a proposal whose bills fared differently where it is", () => {
    expect(versions.newestOf("H1744")).toEqual(["H1744"])
    expect(versions.furthest(["H1744", "S1196"])).toBe("S1196")
  })
})

describe("whether an original is still going", () => {
  it("is while what it went into is", () => {
    expect(versions.isAlive("S335")).toBe(true)
    expect(versions.isAlive("S36")).toBe(true)
    expect(versions.isAlive("H1744")).toBe(false)
  })
})

const bill = (
  id: string,
  actions: string[],
  proposal?: string[]
): ThreadBill => ({
  id,
  title: `An Act relative to ${id}`,
  actions,
  proposal
})
const among = (...bills: ThreadBill[]) =>
  readVersions(new Map(bills.map(b => [b.id, b])), { now })

it("believes a bill's own last action over where it was sent before", () => {
  const { statusOf, newestOf } = among(
    bill("H1", [
      "Accompanied a new draft, see H2",
      "Accompanied a study order, see H9"
    ]),
    bill("H2", ["New draft of H1", "Passed to be engrossed"])
  )
  expect(statusOf("H1")).toMatchObject({ end: "study", went: [] })
  expect(newestOf("H1")).toEqual(["H1"])
})

it("shows the version before one MAPLE has no copy of", () => {
  const { statusOf, newestOf } = among(
    bill("S1", ["Accompanied a new draft, see S900"])
  )
  expect(newestOf("S1")).toEqual(["S1"])
  expect(statusOf("S1").went).toEqual([{ to: "S900", how: "replaced" }])
})

it("comes to one version where two records lead to each other", () => {
  const { newestOf } = among(
    bill("H1", ["New draft of S1", "New draft substituted, see S1"]),
    bill("S1", ["New draft of H1", "New draft substituted, see H1"])
  )
  expect(newestOf("H1")).toHaveLength(1)
  expect(newestOf("H1")).toEqual(newestOf("S1"))
})

it("reads the rest of a proposal, and what its records name, next", () => {
  expect(
    nextToRead(
      new Map([
        ["H1", bill("H1", ["Accompanied a new draft, see H2"], ["H1", "S1"])]
      ])
    ).sort()
  ).toEqual(["H2", "S1"])
})

describe("a conference committee's report no other record names", () => {
  const all = [
    bill("S1", ["Reprinted as amended, see S2"]),
    { ...bill("S2", ["Committee of conference appointed"]), title: "An Act" },
    // One more version with the title, that reports on nothing.
    { ...bill("S3", ["Filed"]), title: "An Act" },
    {
      ...bill("S9", [
        "Reported from the committee of conference",
        "Reported on S2",
        "Enacted and laid before the Governor"
      ]),
      title: "An Act"
    }
  ]
  const pick = (is: (b: ThreadBill) => boolean) =>
    new Map(all.filter(is).map(b => [b.id, b]))
  const byId = jest.fn(async (ids: string[]) => pick(b => ids.includes(b.id)))
  const byTitle = jest.fn(async (titles: string[]) =>
    pick(b => titles.includes(b.title))
  )

  it("is found by the title of the bill it settles", async () => {
    const known = await followVersions(["S1"], { byId, byTitle })
    expect([...known.keys()].sort()).toEqual(["S1", "S2", "S9"])
    expect(readVersions(known).goesOnAs("S1")).toBe("S9")
    expect(byTitle.mock.calls).toEqual([[["An Act"]]])
  })

  it("is not looked for where the bill's own record names it", async () => {
    byTitle.mockClear()
    const named = bill("S2", [
      "Committee of conference appointed",
      "Reported by S9"
    ])
    await followVersions([], { byId, byTitle, known: new Map([["S2", named]]) })
    expect(byTitle).not.toHaveBeenCalled()
  })
})

describe("what the Legislature combined", () => {
  /** Bills by number, each with the lines of its record. */
  const readOf = (record: Record<string, string[]>) =>
    readVersions(
      new Map(
        Object.entries(record).map(([id, actions]): [string, ThreadBill] => [
          id,
          {
            id,
            title: `An Act on ${id}`,
            actions,
            branches: actions.map(() => "House"),
            dates: actions.map((_, i) => `2026-03-0${i + 1}`),
            proposal: id === "H1" || id === "S1" ? ["H1", "S1"] : [id]
          }
        ])
      ),
      { now }
    )

  it("is a new draft of two proposals or more", () => {
    const { combinedIn } = readOf({
      H1: ["Accompanied a new draft, see H90"],
      H2: ["Accompanied a new draft, see H90"],
      H90: ["New draft of H1 and H2"]
    })
    expect(combinedIn("H90")).toEqual({ replaced: ["H1", "H2"], attached: [] })
  })

  it("is not a new draft of one proposal, though it has two bills", () => {
    const { combinedIn } = readOf({
      H1: ["Accompanied a new draft, see H90"],
      S1: ["Accompanied a new draft, see H90"],
      H90: ["New draft of H1 and S1"]
    })
    expect(combinedIn("H90")).toEqual({ replaced: [], attached: [] })
  })

  it("is a bill with another attached, and says which those are", () => {
    expect(versions.combinedIn("S43")).toEqual({
      replaced: [],
      attached: ["S36"]
    })
    expect(versions.combinedIn("S2515")).toEqual({ replaced: [], attached: [] })
  })

  it("is not one bill whose amendments were printed under other numbers", () => {
    const { combinedIn } = readOf({
      H1: [
        "Amended by striking out all after the enacting clause and inserting in place thereof the text of S90"
      ],
      S90: ["Text of an amendment, see H1"]
    })
    expect(combinedIn("H1")).toEqual({ replaced: [], attached: [] })
    expect(combinedIn("S90")).toEqual({ replaced: [], attached: [] })
  })
})

describe("the bill to go by now", () => {
  it.each([
    // Replaced: the last of what came after.
    ["S2549", "S3315"],
    ["S36", "S43"],
    // Set aside, where one with the same text goes on.
    ["H1744", "S1196"],
    ["S1196", "S1196"],
    // Undecided itself, though one with the same text went into a new draft.
    ["H3758", "H3758"]
  ])("for %s is %s", (id, now) => expect(versions.goesOnAs(id)).toBe(now))
})
