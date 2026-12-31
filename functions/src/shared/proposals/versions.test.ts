import type { ThreadBill } from "../lineage"
import { nextToRead, readVersions } from "./versions"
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
