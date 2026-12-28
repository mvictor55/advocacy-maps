import { SUB_ISSUES } from "../../functions/src/shared"
import { query } from "../getStarted/hearings"
import { ISSUES } from "../getStarted/issues"
import { loadIssueOutline, loadSubIssuePage, subIssueMoved } from "./catalog"
import { readInCommittee, readTitles } from "./histories"
import { goesOnAs, relatedSubIssues, subIssuesUnder } from "./subIssues"

jest.mock("typesense", () => ({ SearchClient: jest.fn() }))
jest.mock("../hearing/hearing", () => ({
  fetchHearingData: jest.fn(),
  fetchTranscriptionData: jest.fn()
}))
jest.mock("../firebase", () => ({ app: { options: {} }, firestore: {} }))
jest.mock("../getStarted/hearings", () => ({
  ...jest.requireActual("../getStarted/hearings"),
  query: jest.fn()
}))
jest.mock("./histories", () => ({
  readInCommittee: jest.fn(),
  readTitles: jest.fn(),
  // Nothing filed in these tests has moved to another number.
  readWithLater: jest.fn(async (_court, _heard, read) => read)
}))

const [own, other] = subIssuesUnder("insurance")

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
      subIssuesUnder("insurance").map(s => s.id)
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
    expect(page.subIssues!.unsorted).toBe(2)
  })

  it("leaves a session that goes by hearings as it was", async () => {
    expect((await loadIssueOutline(194, "insurance"))!.subIssues).toBeNull()
    expect(await loadSubIssuePage(194, "insurance", own.id)).toBeNull()
    expect(goesOnAs(194, own.id)).toBeNull()
    expect(goesOnAs(195, own.id)).toBe(own)
  })
})

describe("one page for each sub-issue", () => {
  it("lists another issue's beside its own, never among them", () => {
    for (const { key } of ISSUES) {
      const mine = subIssuesUnder(key)
      for (const related of relatedSubIssues(key))
        expect(mine).not.toContain(related)
    }
    // Housing lists the insurance committee's hearing on home insurance.
    expect(relatedSubIssues("housing").map(s => s.id)).toContain(5372)
  })

  it("leads every other address to it", () => {
    const joined = SUB_ISSUES.find(s => s.from.length > 1)!
    const page = `/issues/195/${joined.issue}/${joined.id}`
    expect(subIssueMoved(195, "arts", joined.id)).toBe(page)
    expect(subIssueMoved(195, joined.issue, joined.from[1])).toBe(page)
  })

  it("leads a closed one to its issue, and no other session anywhere", () => {
    expect(subIssueMoved(195, "housing", 1)).toBe("/issues/195/housing")
    expect(subIssueMoved(195, "nonsense", 1)).toBeNull()
    expect(subIssueMoved(194, "housing", 5372)).toBeNull()
  })
})
