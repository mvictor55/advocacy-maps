import { getBill } from "../db/bills"
import { loadDoc } from "../db/common"
import { getConference } from "../db/conferences"
import { issues } from "./issues"
import { loadIssuePage } from "./load"

jest.mock("../db/bills", () => ({ getBill: jest.fn() }))
jest.mock("../db/common", () => ({ loadDoc: jest.fn() }))
jest.mock("../db/conferences", () => ({ getConference: jest.fn() }))
const mockFlags = { conferences: true, closedConferences: true }
jest.mock("../featureFlags", () => ({ flags: () => mockFlags }))
jest.mock("./issues", () => {
  const issues = [
    {
      id: "ponds",
      court: 194,
      name: "Ponds",
      description: "Bills about ponds.",
      subIssues: [
        {
          id: "pond-safety",
          hearingId: "hearing-1",
          conferenceIds: ["pond-act"]
        },
        { id: "pond-funding", hearingId: "hearing-2" },
        { id: "pond-names", hearingId: "hearing-1", name: "Renamed" }
      ]
    }
  ]
  return {
    issues,
    findIssue: (court: number, id: string) =>
      issues.find(i => i.court === court && i.id === id)
  }
})

const hearing = (EventId: number, bills: [string, string][]) => ({
  content: {
    EventId,
    Name: "Joint Committee on Ponds",
    Description: "Joint Committee on Ponds Hearing on Pond Safety",
    HearingAgendas: [
      {
        Topic: "Pond Safety",
        DocumentsInAgenda: bills.map(([BillNumber, Title]) => ({
          BillNumber,
          GeneralCourtNumber: 194,
          Title
        }))
      }
    ]
  },
  startsAt: { toMillis: () => 1_750_000_000_000 }
})

const bill = (testimonyCount: number) => ({
  testimonyCount,
  endorseCount: testimonyCount,
  neutralCount: 0,
  opposeCount: 0,
  history: [
    { Date: "2025-02-27T00:00:00", Branch: "Senate", Action: "Referred" },
    { Date: "2025-06-16T00:00:00", Branch: "Senate", Action: "Reported" }
  ]
})

beforeEach(() => {
  jest.resetAllMocks()
  mockFlags.conferences = true
  ;(loadDoc as jest.Mock).mockImplementation(async (path: string) =>
    path === "events/hearing-1"
      ? hearing(1, [
          ["H10", "An Act about pond safety"],
          ["S20", "An Act about pond safety"],
          ["H30", "An Act about docks"]
        ])
      : undefined
  )
  ;(getBill as jest.Mock).mockImplementation(async (_court, id: string) =>
    id === "H30" ? undefined : bill(id === "H10" ? 2 : 3)
  )
  ;(getConference as jest.Mock).mockResolvedValue({
    id: "pond-act",
    court: 194,
    name: "Pond Act",
    title: "An Act about ponds",
    status: "appointed"
  })
})

describe("loadIssuePage", () => {
  it("is null for an issue that isn't written", async () => {
    expect(await loadIssuePage(194, "rivers")).toBeNull()
    expect(await loadIssuePage(193, "ponds")).toBeNull()
  })

  it("builds each sub-issue from its hearing's agenda", async () => {
    const page = await loadIssuePage(194, "ponds")
    const [safety] = page!.subIssues

    expect(page!.issue).toEqual({
      id: "ponds",
      court: 194,
      name: "Ponds",
      description: "Bills about ponds."
    })
    expect(safety.hearing).toEqual({
      id: "hearing-1",
      eventId: 1,
      startsAt: 1_750_000_000_000,
      committeeName: "Joint Committee on Ponds"
    })
    expect(safety.billCount).toBe(3)
    expect(safety.groups.map(g => g.bills.map(b => b.id))).toEqual([
      ["S20", "H10"],
      ["H30"]
    ])
  })

  it("counts testimony from MAPLE's bills and takes each one's last action", async () => {
    const [safety] = (await loadIssuePage(194, "ponds"))!.subIssues
    const [s20, h10] = safety.groups[0].bills

    expect(safety.testimonyCount).toBe(5)
    expect(h10.counts).toEqual({ total: 2, endorse: 2, neutral: 0, oppose: 0 })
    expect(s20.latestAction).toEqual({
      date: "2025-06-16T00:00:00",
      branch: "Senate",
      action: "Reported"
    })
  })

  it("keeps a bill MAPLE hasn't fetched, without counts", async () => {
    const [safety] = (await loadIssuePage(194, "ponds"))!.subIssues
    expect(safety.groups[1].bills[0]).toEqual({
      id: "H30",
      court: 194,
      title: "An Act about docks",
      counts: null,
      latestAction: null
    })
  })

  it("names a sub-issue for its hearing's topic unless a name is written", async () => {
    const [safety, , renamed] = (await loadIssuePage(194, "ponds"))!.subIssues
    expect(safety.name).toBe("Pond Safety")
    expect(renamed.name).toBe("Renamed")
  })

  it("leaves a sub-issue empty and unnamed where the hearing is missing", async () => {
    const [, funding] = (await loadIssuePage(194, "ponds"))!.subIssues
    expect(funding.name).toBeNull()
    expect(funding.hearing).toBeNull()
    expect(funding.groups).toEqual([])
    expect(funding.billCount).toBe(0)
  })

  it("links the conferences a sub-issue names", async () => {
    const [safety, funding] = (await loadIssuePage(194, "ponds"))!.subIssues
    expect(safety.conferences).toEqual([
      { court: 194, id: "pond-act", name: "Pond Act", status: "appointed" }
    ])
    expect(funding.conferences).toEqual([])
  })

  it("links no conferences with the conferences flag off, or where one is missing", async () => {
    mockFlags.conferences = false
    expect(
      (await loadIssuePage(194, "ponds"))!.subIssues[0].conferences
    ).toEqual([])

    mockFlags.conferences = true
    ;(getConference as jest.Mock).mockResolvedValue(undefined)
    expect(
      (await loadIssuePage(194, "ponds"))!.subIssues[0].conferences
    ).toEqual([])
  })
})

describe("the issues as written", () => {
  it("gives every issue and sub-issue an id that works in a URL", () => {
    const slug = /^[a-z0-9]+(-[a-z0-9]+)*$/
    const { issues: written } = jest.requireActual("./issues")
    expect(written.length).toBeGreaterThan(0)
    for (const issue of written as typeof issues) {
      expect(issue.id).toMatch(slug)
      const ids = issue.subIssues.map(s => s.id)
      expect(new Set(ids).size).toBe(ids.length)
      for (const s of issue.subIssues) {
        expect(s.id).toMatch(slug)
        expect(s.hearingId).toMatch(/^hearing-\d+$/)
      }
    }
  })
})
