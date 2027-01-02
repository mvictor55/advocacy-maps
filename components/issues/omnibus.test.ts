const mockOn = { omnibusProposals: true }
jest.mock("../featureFlags", () => ({ flags: () => mockOn }))
jest.mock("./conferenceOn", () => ({ conferenceOn: async () => null }))
jest.mock("./neighbors", () => ({ readNeighbors: async () => [] }))
jest.mock("./session", () => ({
  ...jest.requireActual("./session"),
  sessionOver: () => false
}))

/** The record of each bill, by lines: "2025-10-15 House: Passed to be engrossed". */
const RECORDS: Record<string, string[]> = {
  H4615: [
    "2025-10-14 House: Reported",
    "2025-10-15 House: Passed to be engrossed"
  ],
  S2670: ["2025-10-23 Senate: Passed to be engrossed"],
  H4761: [
    "2025-11-25 Executive: Signed by the Governor, Chapter 73 of the Acts of 2025"
  ],
  H5386: ["2026-04-21 House: Referred to the committee"],
  H5576: ["2026-07-08 House: Passed to be engrossed"],
  S3228: ["2026-07-24 Senate: Passed to be engrossed"]
}
const mockRead = jest.fn(async (_: number, ids: readonly string[]) => {
  return new Map(
    ids.map(id => {
      const lines = RECORDS[id] ?? ["2025-02-27 House: Referred"]
      return [
        id,
        {
          id,
          court: 194,
          title: `An Act about ${id}`,
          proposal: ["H341", "S238"].includes(id) ? ["H341", "S238"] : [id],
          dates: lines.map(line => line.slice(0, 10)),
          branches: lines.map(line => line.slice(11, line.indexOf(":"))),
          actions: lines.map(line => line.slice(line.indexOf(":") + 2))
        }
      ]
    })
  )
})
jest.mock("./histories", () => ({
  readHistories: (court: number, ids: string[]) => mockRead(court, ids),
  readWithLater: (court: number, ids: string[]) => mockRead(court, ids)
}))

import { omnibusOf } from "../../functions/src/shared/omnibus"
import {
  carrierOf,
  insideKeyOf,
  listInside,
  listOmnibus,
  loadInCarriers,
  loadInsidePage,
  loadOmnibusPage
} from "./omnibus"

beforeEach(() => {
  mockOn.omnibusProposals = true
})

it("says what happened to a proposal's bills in every bill that carries them", async () => {
  const [found, ...others] = await loadInCarriers(194, ["S238", "H341"])
  expect(others).toEqual([])
  expect(found.happened).toMatchObject({
    how: "law",
    date: "2025-11-25",
    act: "Chapter 73 of the Acts of 2025",
    share: { version: "H4761", found: 17, of: 17 }
  })
  expect(found.carrier.href).toBe(
    "/issues/194/omnibus/budget-2025-supplemental"
  )
  expect(found.checked).toBe(false)
})

it("has one line for each carrier, and says where one left it out", async () => {
  const found = await loadInCarriers(194, ["H4764"])
  expect(
    found.map(({ carrier, happened }) => [carrier.key, happened.how]).sort()
  ).toEqual([
    ["budget-2025-supplemental", "leftOut"],
    ["economic-development", "passedHouse"]
  ])
})

it("finds nothing for a bill that AI ruled out, or with the flag off", async () => {
  expect(await loadInCarriers(194, ["H482"])).toEqual([])
  mockOn.omnibusProposals = false
  expect(await loadInCarriers(194, ["H341"])).toEqual([])
  expect(carrierOf(194, ["H4761"])).toBeNull()
  expect(listInside(194, 5367)).toEqual([])
  expect(listOmnibus(194, "housing")).toEqual([])
})

it("leads from each of a carrier's texts to its page", () => {
  for (const bill of ["H4615", "S2670", "H4761"])
    expect(carrierOf(194, [bill])?.href).toBe(
      "/issues/194/omnibus/budget-2025-supplemental"
    )
  expect(carrierOf(194, ["H341"])).toBeNull()
})

it("lists the proposals in an omnibus proposal, by what each version has", async () => {
  const budget = await loadOmnibusPage(194, "budget-2025-supplemental")
  const racing = budget!.rows.find(({ own }) =>
    own.some(({ bill }) => bill === "H341")
  )!
  expect(racing.own.map(({ bill }) => bill).sort()).toEqual(["H341", "S238"])
  expect(racing.texts.H4615).toMatchObject({ found: 17, of: 17 })
  expect(racing.texts.S2670).toBeNull()

  const housing = await loadOmnibusPage(194, "economic-development")
  expect(housing!.readFor).toBe("housing")
  expect(housing!.rows).toHaveLength(29)
  const href = (key: string) => housing!.rows.find(row => row.key === key)!.href
  // A page of its own, or that of the bill that is just about it.
  expect(href("housing-appeals-committee")).toBe(
    "/issues/194/proposals/housing-appeals-committee"
  )
  expect(href("first-home-savings")).toMatch(/\/proposals\/[HS]\d+$/)
  expect(housing!.checked).toBe(false)
  expect(await loadOmnibusPage(194, "nothing")).toBeNull()
})

it("lists on a sub-issue's page those with no bill of their own", () => {
  const { inside } = omnibusOf(194)
  const one = inside.find(({ key }) => key === "housing-appeals-committee")!
  const names = listInside(194, one.subIssues[0]).map(({ href }) => href)
  expect(names).toContain("/issues/194/proposals/housing-appeals-committee")
  // Those with one are on the list of bills already.
  expect(names.every(href => !/\/[HS]\d+$/.test(href))).toBe(true)
})

describe("a proposal with no bill of its own", () => {
  const load = (omnibus = omnibusOf(194)) =>
    loadInsidePage(194, "housing-appeals-committee", omnibus)

  it("has a page, with the bills that hold it beside others", async () => {
    const page = await load()
    expect(page).toMatchObject({
      insideKey: "housing-appeals-committee",
      happened: { how: "passedSenate", share: { version: "S3228", bill: null } }
    })
    if (!page || "bill" in page) throw Error("No page")
    expect(page.before.map(({ bill }) => bill)).toEqual(["S993", "S2835"])
    expect(page.texts.map(({ bill }) => bill)).toEqual(["S3228"])
  })

  it("keeps its address when a bill of its own turns up", async () => {
    const before = omnibusOf(194)
    const now = {
      ...before,
      inside: before.inside.map(one =>
        one.key === "housing-appeals-committee"
          ? { ...one, own: ["S3300"] }
          : one
      )
    }
    expect(await load(now)).toEqual({ bill: "S3300" })
    expect(insideKeyOf(now, ["S3300"])).toBe("housing-appeals-committee")
    expect(insideKeyOf(before, ["S3300"])).toBeNull()
  })

  it("has none by a key that is a bill's proposal, or nobody's", async () => {
    expect(await loadInsidePage(194, "first-home-savings")).toBeNull()
    expect(await loadInsidePage(194, "nothing")).toBeNull()
  })
})
