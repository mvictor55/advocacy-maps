import { readFileSync } from "fs"
import { join } from "path"
import {
  MANY_SUBJECTS,
  ONE_PERSON,
  OTHER_PART,
  sortedByNumber,
  subIssuesOf
} from "../../functions/src/shared"
import { readLists } from "../../functions/src/shared/sortedBills/lists"
import { issueNamesFile } from "../../scripts/name-issues"
import { subIssueGuide } from "../../scripts/sub-issue-guide"
import { SUB_ISSUES_PAGE, subIssuesPage } from "../../scripts/sub-issue-tables"
import { getHearing, query } from "../getStarted/hearings"
import { movedWithIssue } from "./address"
import { loadIssueOutline, loadSubIssuePage, partMoved } from "./catalog"
import { readInCommittee, readWithLater } from "./histories"
import type { Proposal } from "./proposals"
import { elsewhereIn, placesOfProposal, subIssueMenu } from "./subIssues"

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
  // Nothing filed in these tests has moved to another number.
  readWithLater: jest.fn(async (_court, _heard, read) => read)
}))

const [own, other] = subIssuesOf("insurance")
/** Titles of last session's under a sub-issue, one for each proposal. */
const titleUnder = (part: number) =>
  readLists(194).find(b => b.place?.part === part)!.title

const bill = (id: string, title: string) =>
  [id, { id, title, actions: ["Referred to the committee"] }] as const

describe("the sub-issues of a new session", () => {
  beforeEach(() => {
    // The new session has held no hearings, and its index lists no bills yet.
    ;(query as jest.Mock).mockResolvedValue([{ found: 0, hits: [] }])
    ;(readInCommittee as jest.Mock).mockResolvedValue(
      new Map([
        bill("H1", titleUnder(own.id)),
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

  it("narrows a sub-issue's page to its own", async () => {
    const page = (await loadSubIssuePage(195, "insurance", own.id))!
    expect(page.name).toBe(own.name)
    expect(page.proposals!.map(p => p.billId)).toEqual(["H1"])
  })

  it("has a page before it has a bill", async () => {
    const page = (await loadSubIssuePage(195, "insurance", other.id))!
    expect(page.proposals).toEqual([])
    expect(page.voices).toBeNull()
  })

  it("is found from the issue a part was in before", async () => {
    expect(await partMoved(194, "insurance", 5402)).toBe(
      "/issues/194/health-costs/5402"
    )
  })

  it("is found by an address under an issue since closed", () => {
    const moved = (key: string, rest = "") =>
      movedWithIssue(194, key, `/issues/194/${key}${rest}`)
    expect(moved("small-business")).toBe("/issues/194/economy")
    expect(moved("emergencies", "/5383/H1?from=email")).toBe(
      "/issues/194/public-safety/5383/H1?from=email"
    )
    expect(moved("economy", "/5284")).toBeNull()
    expect(moved("nonsense")).toBeNull()
  })

  it("leaves a session that goes by hearings as it was", async () => {
    expect((await loadIssueOutline(193, "insurance"))!.subIssues).toBeNull()
    expect(await loadSubIssuePage(193, "insurance", own.id)).toBeNull()
  })
})

describe("a new session's bill sent to a committee", () => {
  beforeEach(() => {
    ;(query as jest.Mock).mockResolvedValue([{ found: 0, hits: [] }])
    ;(readInCommittee as jest.Mock).mockImplementation(
      async (_court: number, committees: string[]) =>
        new Map(
          committees.includes("J26")
            ? [
                [
                  "H1",
                  {
                    id: "H1",
                    title: "An Act relative to something new",
                    actions: [
                      "Referred to the committee on Revenue",
                      "Senate concurred"
                    ],
                    dates: ["2027-02-16T10:00:00", "2027-02-16T10:00:00"]
                  }
                ]
              ]
            : []
        )
    )
  })

  it("is under the committee's issue, not sorted yet, with its record", async () => {
    const page = (await loadIssueOutline(195, "taxes"))!
    expect(page.proposals).toMatchObject([
      {
        billId: "H1",
        under: [{ issue: "taxes", part: null }],
        heardBy: [],
        sentTo: { committee: "Revenue Committee", date: "2027-02-16T10:00:00" }
      }
    ])
    expect(page.subIssues!.unsorted).toBe(1)
    expect(page.record).toEqual({})
    // It is on no other issue's page.
    expect((await loadIssueOutline(195, "housing"))!.proposals).toEqual([])
  })

  it("has a page of what is not sorted yet, with the same record", async () => {
    const page = (await loadSubIssuePage(195, "taxes", null))!
    expect(page.proposals).toMatchObject([
      { billId: "H1", sentTo: { committee: "Revenue Committee" } }
    ])
  })
})

describe("an issue's bills, sorted one by one", () => {
  // Hearings of the 194th: two of Housing's own, the petitions', whose
  // committee no issue has, and the revenue committee's on housing taxes,
  // where H8 is about housing and H9004 is not. Housing's own heard S2701, which
  // is about older adults.
  const held = [
    { eventId: 5131, committeeCode: "J28", billNumbers: ["H1", "S9001", "H2"] },
    {
      eventId: 5474,
      committeeCode: "J28",
      billNumbers: ["H3", "H9007", "S2701"]
    },
    { eventId: 5598, committeeCode: "J52", billNumbers: ["H5000"] },
    // H56 covers many subjects (sortedBills/194/many.txt).
    { eventId: 5366, committeeCode: "J26", billNumbers: ["H9004", "H8", "H56"] }
  ]
  let part: Map<string, string[]>
  beforeAll(async () => {
    part = new Map()
    for (const [id, places] of (await sortedByNumber(194)).places) {
      const [{ issue, part: at }, ...others] = places
      if (issue === "housing" && others.length === 0)
        part.set(String(at), [...(part.get(String(at)) ?? []), id])
    }
  })
  const [rent, vouchers] = subIssuesOf("housing")
  const OLDER = readLists(194).find(b => b.id === "S2701")!.place!.part
  const saleFees = subIssuesOf("housing").find(s => s.id === 1000076)!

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
          S9001: "An Act licensing beekeepers",
          H2: "An Act expanding vouchers for veterans",
          H3: "An Act inspecting vacation cottages",
          H9004: "An Act taxing empty storefronts",
          H5000: "An Initiative Petition for small lots",
          H8: "An Act taxing empty homes",
          H56: "An Act on everything a town does",
          S2701: "An Act on billing at assisted living",
          H9007: "Resolve studying old bridges"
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
    // S9001 and H9007 are in no file.
    expect(unsorted).toBe(2)
    expect(page.proposals!.map(p => p.id)).not.toContain("H9004")
  })

  it("has what another committee heard on it, and marks what is another's", async () => {
    const page = (await loadIssueOutline(194, "housing"))!
    const underOf = (id: string) =>
      page.proposals!.find(p => p.id === id)?.under
    expect(underOf("H3166")).toEqual([{ issue: "housing", part: saleFees.id }])
    // Heard here, and sorted under another issue.
    expect(underOf("S2701")).toEqual([{ issue: "older-adults", part: OLDER }])
    expect(page.proposals).toHaveLength(8)
  })

  it("marks a bill that covers many subjects, and counts it in no part", async () => {
    const page = (await loadIssueOutline(194, "taxes"))!
    expect(
      Object.fromEntries(page.proposals!.map(p => [p.id, p.under]))
    ).toEqual({
      H9004: [{ issue: "taxes", part: null }],
      H3166: [{ issue: "housing", part: saleFees.id }],
      H56: [{ issue: "taxes", part: MANY_SUBJECTS }]
    })
    expect(page.subIssues!.unsorted).toBe(1)
    // No sub-issue holds such bills; they have a page of their own.
    expect(await partMoved(194, "taxes", MANY_SUBJECTS)).toBe(
      "/issues/194/budget-and-bonds"
    )
  })

  it("has a page for the bills that fit none, and no hearings but theirs", async () => {
    const page = (await loadSubIssuePage(194, "housing", OTHER_PART))!
    expect(page.name).toBeNull()
    expect(page.proposals).toHaveLength(1)
    expect(page.hearings.map(h => h.id)).toEqual([5474])
  })
})

describe("a proposal with several sub-issues", () => {
  const { issue } = own
  const proposal = (id: string, under: Proposal["under"]) =>
    ({ id, numbers: [id], earlier: [], under } as unknown as Proposal)
  const both = proposal("H1", [
    { issue, part: own.id },
    { issue, part: other.id }
  ])
  const away = proposal("H2", [
    { issue: "housing", part: 5367 },
    { issue: "energy", part: 5445 }
  ])

  it("is under each, and one of the issue's all the same", () => {
    const menu = subIssueMenu("insurance", [both, away])
    expect(menu.entries.filter(({ count }) => count > 0)).toHaveLength(2)
    expect(menu.own).toBe(1)
  })

  it("is with each issue its sub-issues are of, where this has none", () => {
    expect(elsewhereIn("insurance", [both, away])).toMatchObject([
      { issue: "housing", count: 1 },
      { issue: "energy", count: 1 }
    ])
    expect(elsewhereIn("energy", [away])).toEqual([])
  })

  it("has those of all its bills, and of what it replaced", async () => {
    const places = await placesOfProposal(
      194,
      "insurance",
      {
        numbers: ["H99999", "H3166"],
        earlier: [{ id: "S2701", title: "", numbers: ["S2701"], testimony: 0 }]
      },
      () => undefined
    )
    expect(places.map(({ issue }) => issue)).toEqual([
      "housing",
      "older-adults"
    ])
  })
})

describe("a bill about one person", () => {
  const places = (numbers: string[], before: string[] = []) =>
    placesOfProposal(
      194,
      "public-employees",
      {
        numbers,
        earlier: before.map(id => ({
          id,
          title: "",
          numbers: [id],
          testimony: 0
        }))
      },
      () => undefined
    )
  const one = [{ issue: "public-employees", part: ONE_PERSON }]

  it("is under its committee's issue and no sub-issue", async () => {
    // A sick leave bank.
    expect(await places(["H4102"])).toEqual(one)
    // A new draft of one, which is on no list itself.
    expect(await places(["H99999"], ["H4102"])).toEqual(one)
  })

  it("is counted by itself, and not among other issues' sub-issues", () => {
    const proposal = { id: "H4102", numbers: ["H4102"], under: one }
    const menu = subIssueMenu("public-employees", [
      proposal as unknown as Proposal
    ])
    expect(menu).toMatchObject({ onePerson: 1, own: 0, unsorted: 0 })
    expect(menu.elsewhere).toEqual([])
  })
})

describe("one page for each part", () => {
  it("leads every other address to it", async () => {
    for (const { id, issue } of [own, subIssuesOf("housing")[0]])
      expect(await partMoved(195, "arts", id)).toBe(
        `/issues/195/${issue}/${id}`
      )
  })

  it("leads a hearing that is no part's number to the hearing", async () => {
    ;(getHearing as jest.Mock).mockImplementation(async (id: number) => ({
      id,
      court: 194,
      committeeCode: "J28"
    }))
    expect(await partMoved(194, "housing", 5131)).toBe("/hearing/5131")
    expect(await partMoved(194, "older-adults", 5131)).toBe("/hearing/5131")
  })

  it("leads one there is not to its issue, and no earlier session anywhere", async () => {
    ;(getHearing as jest.Mock).mockResolvedValue(null)
    expect(await partMoved(195, "housing", 1)).toBe("/issues/195/housing")
    expect(await partMoved(194, "taxes", null)).toBe("/issues/194/taxes")
    expect(await partMoved(195, "nonsense", 1)).toBeNull()
    expect(await partMoved(193, "taxes", 1)).toBeNull()
  })
})

it("has given the MCP server the names the site has", () => {
  // `yarn index-sorted-bills` writes it again.
  expect(
    readFileSync(join(__dirname, "../../mcp-server/issueNames.ts"), "utf8")
  ).toBe(issueNamesFile())
})

it("has given AI the rules in docs/sorting-rules.md and every sub-issue", () => {
  // `yarn index-sorted-bills` writes it again.
  expect(
    readFileSync(join(__dirname, "../../llm/sub_issue_guide.md"), "utf8")
  ).toBe(subIssueGuide())
})

it("lists every sub-issue, with its proposals, in docs/issue-parts.md", async () => {
  // `yarn index-sorted-bills` writes it again.
  expect(readFileSync(SUB_ISSUES_PAGE, "utf8")).toBe(await subIssuesPage())
})
