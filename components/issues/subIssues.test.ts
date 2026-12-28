import {
  OTHER_PART,
  sortedBills,
  SUB_ISSUES,
  subIssuesOf
} from "../../functions/src/shared"
import { getHearing, query } from "../getStarted/hearings"
import { loadIssueOutline, loadSubIssuePage, partMoved } from "./catalog"
import { readInCommittee, readTitles, readWithLater } from "./histories"
import { findProposal, loadThreadAt } from "./loadThread"
import { goesOnAs } from "./subIssues"

jest.mock("typesense", () => ({ SearchClient: jest.fn() }))
jest.mock("../hearing/hearing", () => ({
  fetchHearingData: jest.fn(),
  fetchTranscriptionData: jest.fn()
}))
jest.mock("../firebase", () => ({ app: { options: {} }, firestore: {} }))
jest.mock("../getStarted/hearings", () => ({
  ...jest.requireActual("../getStarted/hearings"),
  query: jest.fn(),
  getHearing: jest.fn()
}))
jest.mock("./histories", () => ({
  readInCommittee: jest.fn(),
  readTitles: jest.fn(),
  // Nothing filed in these tests has moved to another number.
  readWithLater: jest.fn(async (_court, _heard, read) => read)
}))

const [own, other] = subIssuesOf("insurance")

const bill = (id: string, title: string) =>
  [id, { id, title, actions: ["Referred to the committee"] }] as const

describe("the sub-issues of a new session", () => {
  beforeEach(() => {
    // Last session's hearings; the new session has held none.
    ;(query as jest.Mock).mockImplementation(async ([{ filter_by }]) => [
      filter_by === "court:=194"
        ? {
            found: 1,
            hits: [
              {
                document: {
                  eventId: own.id,
                  startsAt: 1000,
                  committeeCode: "J11",
                  agendaTopics: ["Last session's name"],
                  billNumbers: ["H10"]
                }
              }
            ]
          }
        : { found: 0, hits: [] }
    ])
    ;(readTitles as jest.Mock).mockResolvedValue(
      new Map([bill("H10", "An Act to insure old roofs")])
    )
    ;(readInCommittee as jest.Mock).mockResolvedValue(
      new Map([
        bill("H1", "An Act insuring old roofs"),
        bill("H2", "An Act relative to something new")
      ])
    )
  })

  it("counts what is under each, and what is under none", async () => {
    const page = (await loadIssueOutline(195, "insurance"))!
    expect(page.proposals).toHaveLength(2)
    const { entries, unsorted } = page.subIssues!
    expect(entries.map(e => e.id)).toEqual(
      subIssuesOf("insurance").map(s => s.id)
    )
    expect(entries.find(e => e.id === own.id)?.count).toBe(1)
    expect(entries.find(e => e.id === other.id)?.count).toBe(0)
    expect(unsorted).toBe(1)
  })

  it("narrows a sub-issue's page to its own, with what came before", async () => {
    const page = (await loadSubIssuePage(195, "insurance", own.id))!
    expect(page.name).toBe(own.name)
    expect(page.proposals!.map(p => p.billId)).toEqual(["H1"])
    expect(page.before.court).toBe(194)
    expect(page.before.hearings.map(h => h.label)).toEqual([
      "Last session's name"
    ])
  })

  it("has a page before it has a bill", async () => {
    const page = (await loadSubIssuePage(195, "insurance", other.id))!
    expect(page.proposals).toEqual([])
    expect(page.voices).toBeNull()
  })

  it("still lists every proposal where last session can't be read", async () => {
    ;(readTitles as jest.Mock).mockRejectedValue(new Error("down"))
    const page = (await loadIssueOutline(195, "insurance"))!
    expect(page.proposals).toHaveLength(2)
    // How many are sorted can't be told, so the page doesn't say.
    expect(page.subIssues!.unsorted).toBeNull()
  })

  it("leaves a session that goes by hearings as it was", async () => {
    expect((await loadIssueOutline(194, "insurance"))!.subIssues).toBeNull()
    expect(await loadSubIssuePage(194, "insurance", own.id)).toBeNull()
    expect(goesOnAs(194, own.id)).toBeNull()
    expect(goesOnAs(195, own.id)).toBe(own)
  })
})

describe("Housing beside an issue that goes by its hearings", () => {
  // Hearings of the 194th: two of Housing's own, the petitions', whose
  // committee no issue has, and the revenue committee's on housing taxes,
  // where H8 is about housing and H4 is not. Housing's own heard S2701, which
  // is about older adults.
  const held = [
    { eventId: 5131, committeeCode: "J28", billNumbers: ["H1", "S1", "H2"] },
    { eventId: 5474, committeeCode: "J28", billNumbers: ["H3", "H7", "S2701"] },
    { eventId: 5598, committeeCode: "J52", billNumbers: ["H5000"] },
    { eventId: 5366, committeeCode: "J26", billNumbers: ["H4", "H8"] }
  ]
  let part: Map<string, string[]>
  beforeAll(async () => {
    part = new Map()
    for (const { id, part: at } of await sortedBills(194, "housing"))
      part.set(String(at), [...(part.get(String(at)) ?? []), id])
  })
  const [rent, vouchers] = subIssuesOf("housing")
  const affordable = subIssuesOf("housing").find(s => s.id === 5240)!

  beforeEach(() => {
    // Real numbers of the sorted file stand in for the tests' own.
    const real: Record<string, string> = {
      H1: part.get(String(rent.id))![0],
      H2: part.get(String(vouchers.id))![0],
      H3: part.get(String(OTHER_PART))![0],
      H5000: "H5000",
      H8: "H3166"
    }
    const name = (id: string) => real[id] ?? id
    ;(query as jest.Mock).mockResolvedValue([
      {
        found: held.length,
        hits: held.map((h, i) => ({
          document: {
            ...h,
            startsAt: 1000 * (i + 1),
            agendaTopics: [`Hearing ${h.eventId}`],
            billNumbers: h.billNumbers.map(name)
          }
        }))
      }
    ])
    ;(readWithLater as jest.Mock).mockResolvedValue(
      new Map(
        Object.entries({
          H1: "An Act capping late fees",
          S1: "An Act licensing beekeepers",
          H2: "An Act expanding vouchers for veterans",
          H3: "An Act inspecting vacation cottages",
          H4: "An Act taxing empty storefronts",
          H5000: "An Initiative Petition for small lots",
          H8: "An Act taxing empty homes",
          S2701: "An Act on billing at assisted living",
          H7: "Resolve studying old bridges"
        }).map(([id, title]) => bill(name(id), title))
      )
    )
    ;(readInCommittee as jest.Mock).mockResolvedValue(new Map())
  })

  it("puts each of its bills in one part, and says which nobody has sorted", async () => {
    const page = (await loadIssueOutline(194, "housing"))!
    const { entries, other, unsorted } = page.subIssues!
    expect(entries.map(e => e.name)).toEqual(
      subIssuesOf("housing").map(s => s.name)
    )
    expect(entries.find(e => e.id === rent.id)?.count).toBe(1)
    expect(entries.find(e => e.id === vouchers.id)?.count).toBe(1)
    expect(other).toBe(1)
    // S1 and H7 are in no file.
    expect(unsorted).toBe(2)
    expect(page.proposals!.map(p => p.id)).not.toContain("H4")
  })

  it("has what another committee heard on it, and marks what is another's", async () => {
    const page = (await loadIssueOutline(194, "housing"))!
    const underOf = (id: string) =>
      page.proposals!.find(p => p.id === id)?.under
    expect(underOf("H3166")).toEqual({ issue: "housing", part: affordable.id })
    // Heard here, and sorted under an issue that goes by its hearings.
    expect(underOf("S2701")).toEqual({ issue: "older-adults", part: 5474 })
    expect(page.proposals).toHaveLength(8)
  })

  it("leaves the other issue's parts its hearings, and marks what is Housing's", async () => {
    const page = (await loadIssueOutline(194, "taxes"))!
    expect(page.subIssues).toBeNull()
    expect(page.issue.hearings.map(h => h.id)).toEqual([5366])
    expect(page.proposals!.map(p => [p.id, p.under])).toEqual(
      expect.arrayContaining([
        ["H4", undefined],
        ["H3166", { issue: "housing", part: affordable.id }]
      ])
    )
    // A bill sorted here that Housing's committee heard, under no part.
    const older = (await loadIssueOutline(194, "older-adults"))!
    expect(older.proposals!.map(p => p.id)).toEqual(["S2701"])
    expect(older.issue.hearings).toEqual([])
  })

  it("has a page for the bills that fit none, and no hearings but theirs", async () => {
    const page = (await loadSubIssuePage(194, "housing", OTHER_PART))!
    expect(page.name).toBeNull()
    expect(page.proposals).toHaveLength(1)
    expect(page.hearings.map(h => h.id)).toEqual([5474])
  })

  it("finds a proposal's one page by any of its bills, whatever named its part", async () => {
    const [first] = part.get(String(rent.id))!
    const page = `/issues/194/housing/${rent.id}/${first}`
    expect(await findProposal(194, "housing", first)).toMatchObject({
      href: page,
      page: { eventId: 5131, billId: first, part: rent.id }
    })
    // By its hearing, by a part it is not in, and where it is not sorted.
    for (const segment of ["5131", "other", "unsorted", "5367"])
      expect(await loadThreadAt(194, "housing", segment, first)).toEqual({
        moved: page
      })
    expect(await loadThreadAt(194, "housing", "5131", "H7")).toEqual({
      moved: "/issues/194/housing/unsorted/H7"
    })
    // Another committee's, sorted here, and one of Housing's sorted elsewhere.
    expect(await loadThreadAt(194, "housing", "5366", "H3166")).toEqual({
      moved: `/issues/194/housing/${affordable.id}/H3166`
    })
    expect(await loadThreadAt(194, "housing", "other", "S2701")).toEqual({
      moved: "/issues/194/older-adults/5474/S2701"
    })
    // One Housing no longer lists is still where its hearing is.
    ;(getHearing as jest.Mock).mockResolvedValue({
      id: 5366,
      court: 194,
      committeeCode: "J26"
    })
    expect(await loadThreadAt(194, "housing", "5366", "H4")).toEqual({
      moved: "/issues/194/taxes/5366/H4"
    })
    ;(getHearing as jest.Mock).mockResolvedValue(null)
    expect(await loadThreadAt(194, "housing", "5131", "H99999")).toBeNull()
    expect(await loadThreadAt(194, "housing", "nowhere", first)).toBeNull()
  })
})

describe("one page for each part", () => {
  it("leads every other address to it", async () => {
    const joined = SUB_ISSUES.find(s => s.from.length > 1)!
    const page = `/issues/195/${joined.issue}/${joined.id}`
    expect(await partMoved(195, "arts", joined.id)).toBe(page)
    expect(await partMoved(195, joined.issue, joined.from[1])).toBe(page)
  })

  it("leads a hearing of an issue since sorted to the hearing", async () => {
    ;(getHearing as jest.Mock).mockImplementation(async (id: number) => ({
      id,
      court: 194,
      committeeCode: id === 5366 ? "J26" : "J28"
    }))
    expect(await partMoved(194, "housing", 5131)).toBe("/hearing/5131")
    // Another committee's is under that committee's issue.
    expect(await partMoved(194, "housing", 5366)).toBe("/issues/194/taxes/5366")
    // So is a hearing asked for under an issue that never held it.
    expect(await partMoved(194, "older-adults", 5131)).toBe("/hearing/5131")
  })

  it("leads one there is not to its issue, and no other session anywhere", async () => {
    ;(getHearing as jest.Mock).mockResolvedValue(null)
    expect(await partMoved(195, "housing", 1)).toBe("/issues/195/housing")
    expect(await partMoved(194, "housing", null)).toBe("/issues/194/housing")
    expect(await partMoved(195, "nonsense", 1)).toBeNull()
    expect(await partMoved(194, "taxes", 1)).toBeNull()
  })
})
