import { getBill } from "../db/bills"
import { loadDoc } from "../db/common"
import { getConference } from "../db/conferences"
import { issues } from "./issues"
import { loadIssuePage } from "./load"

jest.mock("../db/bills", () => ({ getBill: jest.fn() }))
jest.mock("../db/common", () => ({ loadDoc: jest.fn() }))
jest.mock("../db/conferences", () => ({ getConference: jest.fn() }))
const mockFlags = {
  conferences: true,
  closedConferences: true,
  issueNeeds: true
}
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
    },
    {
      id: "weeds",
      court: 194,
      name: "Weeds",
      description: "Bills about weeds.",
      partOf: "ponds",
      needs: {
        intro: "One town asked.",
        method: "Counted by hand.",
        assessments: [],
        needs: []
      },
      subIssues: [
        {
          id: "pond-weeds",
          name: "Pond Weeds",
          billIds: ["H40", "H99", "S20"],
          conferenceIds: ["pond-act"]
        }
      ]
    }
  ]
  return {
    issues,
    findIssue: (court: number, id: string) =>
      issues.find(i => i.court === court && i.id === id)
  }
})

// H10 and S20 have the same text, by the rule or by hand.
jest.mock("../../functions/src/shared", () => ({
  ...jest.requireActual("../../functions/src/shared"),
  numbersWith: async (_court: number, id: string) =>
    ["H10", "S20"].includes(id) ? ["H10", "S20"] : [id]
}))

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
  startsAt: { toMillis: () => 1_750_000_000_000 },
  videos: [
    { url: "a", title: "Part 1", transcriptionId: null },
    { url: "b", title: "Part 2", transcriptionId: "tr-2" }
  ]
})

const bill = (
  testimonyCount: number,
  Action = "Read second",
  content: {
    Title?: string
    PrimarySponsor?: { Name: string; Id?: string | null; Type?: number }
  } = {}
) => ({
  content,
  testimonyCount,
  endorseCount: testimonyCount,
  neutralCount: 0,
  opposeCount: 0,
  history: [
    { Date: "2025-02-27T00:00:00", Branch: "Senate", Action: "Referred" },
    { Date: "2025-06-16T00:00:00", Branch: "Senate", Action }
  ]
})

const bills: Record<string, ReturnType<typeof bill>> = {
  H10: bill(2),
  S20: bill(3, "Read second", {
    Title: " An Act about pond safety ",
    PrimarySponsor: { Name: "Ada Reed" }
  }),
  H40: bill(0, "Accompanied a study order, see S99", {
    Title: "An Act about weeds"
  }),
  // As a conference committee's report names the committee.
  H50: bill(0, "New draft substituted, see S77", {
    PrimarySponsor: { Id: null, Name: "Heron Protection", Type: 2 }
  })
}

beforeEach(() => {
  jest.resetAllMocks()
  mockFlags.conferences = true
  ;(loadDoc as jest.Mock).mockImplementation(async (path: string) =>
    path === "events/hearing-1"
      ? hearing(1, [
          ["H40", "An Act about weeds"],
          ["H10", "An Act about pond safety"],
          ["S20", "An Act about pond safety"],
          ["H30", "An Act about docks"],
          ["H50", "An Act about herons"]
        ])
      : undefined
  )
  ;(getBill as jest.Mock).mockImplementation(
    async (_court, id: string) => bills[id]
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
      description: "Bills about ponds.",
      needs: null,
      partOf: null
    })
    expect(safety.hearing).toEqual({
      id: "hearing-1",
      eventId: 1,
      startsAt: 1_750_000_000_000,
      committeeName: "Joint Committee on Ponds",
      // Numbered by the video's place, so the hearing's page opens the same one.
      transcripts: [{ video: 2, transcriptionId: "tr-2" }]
    })
    expect(safety.billCount).toBe(5)
    expect(safety.groups.map(g => g.bills.map(b => b.id))).toContainEqual([
      "S20",
      "H10"
    ])
  })

  it("orders groups: testimony first, then bills that moved, then the rest, set-aside last", async () => {
    const [safety] = (await loadIssuePage(194, "ponds"))!.subIssues
    expect(safety.groups.map(g => g.bills[0].id)).toEqual([
      "S20",
      "H50",
      "H30",
      "H40"
    ])
  })

  it("reads where each bill stands from its latest action", async () => {
    const [safety] = (await loadIssuePage(194, "ponds"))!.subIssues
    const byId = Object.fromEntries(
      safety.groups.flatMap(g => g.bills).map(b => [b.id, b])
    )
    expect(byId.H50).toMatchObject({ outcome: "continued", continuedIn: "S77" })
    expect(byId.H40).toMatchObject({ outcome: "study", continuedIn: null })
    expect(byId.S20).toMatchObject({ outcome: null, continuedIn: null })
  })

  it("counts testimony from MAPLE's bills and takes each one's last action", async () => {
    const [safety] = (await loadIssuePage(194, "ponds"))!.subIssues
    const [s20, h10] = safety.groups[0].bills

    expect(safety.testimonyCount).toBe(5)
    expect(h10.counts).toEqual({
      total: 2,
      cosigns: 0,
      endorse: 2,
      neutral: 0,
      oppose: 0
    })
    expect(s20.latestAction).toEqual({
      date: "2025-06-16T00:00:00",
      branch: "Senate",
      action: "Read second"
    })
  })

  it("keeps a bill MAPLE hasn't fetched, without counts", async () => {
    const [safety] = (await loadIssuePage(194, "ponds"))!.subIssues
    expect(safety.groups[2].bills[0]).toEqual({
      id: "H30",
      court: 194,
      title: "An Act about docks",
      sponsor: null,
      counts: null,
      latestAction: null,
      outcome: null,
      continuedIn: null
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

describe("a sub-issue of bills chosen by hand", () => {
  it("lists the chosen bills under MAPLE's titles, with no hearing", async () => {
    const page = await loadIssuePage(194, "weeds")
    const [weeds] = page!.subIssues

    expect(weeds).toMatchObject({
      id: "pond-weeds",
      name: "Pond Weeds",
      chosen: true,
      hearing: null,
      testimonyCount: 3
    })
    expect(loadDoc).not.toHaveBeenCalled()
    // Testimony first; a bill MAPLE has no copy of (H99) is left out.
    expect(weeds.groups.map(g => [g.title, g.bills.map(b => b.id)])).toEqual([
      ["An Act about pond safety", ["S20"]],
      ["An Act about weeds", ["H40"]]
    ])
    expect(weeds.billCount).toBe(2)
  })

  it("names each bill's sponsor and reads where it stands", async () => {
    const [weeds] = (await loadIssuePage(194, "weeds"))!.subIssues
    const [s20, h40] = weeds.groups.map(g => g.bills[0])
    expect(s20.sponsor).toBe("Ada Reed")
    expect(h40).toMatchObject({ sponsor: null, outcome: "study" })
  })

  it("names no sponsor where the needs are off", async () => {
    mockFlags.issueNeeds = false
    const [weeds] = (await loadIssuePage(194, "weeds"))!.subIssues
    expect(weeds.groups.map(g => g.bills[0].sponsor)).toEqual([null, null])
    mockFlags.issueNeeds = true
  })

  it("shows an action without its markup, and a decision over a later hearing notice", async () => {
    ;(getBill as jest.Mock).mockImplementation(async (_court, id: string) => ({
      ...bills[id],
      content: { Title: "An Act about weeds" },
      history: [
        {
          Date: "2025-07-31T00:00:00",
          Branch: "House",
          Action: "Accompanied a new draft, see H77"
        },
        ...(id === "H40"
          ? [
              {
                Date: "2025-08-28T00:00:00",
                Branch: "Joint",
                Action:
                  "Hearing rescheduled to 04/29/2025<br> <span>Hearing updated to New End Time</span>"
              }
            ]
          : [
              {
                Date: "2025-08-28T00:00:00",
                Branch: "House",
                Action: "Reporting date extended<br>to Friday"
              }
            ])
      ]
    }))
    const [weeds] = (await loadIssuePage(194, "weeds"))!.subIssues
    const byId = Object.fromEntries(
      weeds.groups.flatMap(g => g.bills).map(b => [b.id, b])
    )
    expect(byId.H40).toMatchObject({
      latestAction: {
        date: "2025-07-31T00:00:00",
        action: "Accompanied a new draft, see H77"
      },
      outcome: "continued",
      continuedIn: "H77"
    })
    expect(byId.S20.latestAction?.action).toBe(
      "Reporting date extended to Friday"
    )
  })

  it("links the conferences it names", async () => {
    const [weeds] = (await loadIssuePage(194, "weeds"))!.subIssues
    expect(weeds.conferences).toEqual([
      { court: 194, id: "pond-act", name: "Pond Act", status: "appointed" }
    ])
  })
})

describe("an issue's needs and the issue it is part of", () => {
  it("passes the needs through as written, and null where there are none", async () => {
    const page = await loadIssuePage(194, "weeds")
    expect(page!.issue.needs).toEqual({
      intro: "One town asked.",
      method: "Counted by hand.",
      assessments: [],
      needs: []
    })
  })

  it("names the issue it is a part of", async () => {
    expect((await loadIssuePage(194, "weeds"))!.issue.partOf).toEqual({
      id: "ponds",
      name: "Ponds"
    })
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
        if ("billIds" in s) {
          expect(s.billIds.length).toBeGreaterThan(0)
          expect(new Set(s.billIds).size).toBe(s.billIds.length)
          for (const id of s.billIds) expect(id).toMatch(/^[HS]\d+$/)
        } else {
          expect(s.hearingId).toMatch(/^hearing-\d+$/)
        }
      }
    }
  })

  it("points every need at assessments, sub-issues and issues that exist", () => {
    const { issues: written } = jest.requireActual("./issues")
    for (const issue of written as typeof issues) {
      if (issue.partOf) {
        expect(written.map((i: { id: string }) => i.id)).toContain(issue.partOf)
      }
      if (!issue.needs) continue
      const assessments = issue.needs.assessments.map(a => a.id)
      expect(new Set(assessments).size).toBe(assessments.length)
      for (const a of issue.needs.assessments) {
        expect(a.url).toMatch(/^https:\/\//)
      }
      for (const need of issue.needs.needs) {
        expect(need.namedBy.length).toBeGreaterThan(0)
        expect(new Set(need.namedBy).size).toBe(need.namedBy.length)
        for (const id of need.namedBy) expect(assessments).toContain(id)
        if (need.subIssueId) {
          expect(issue.subIssues.map(s => s.id)).toContain(need.subIssueId)
        }
        if (need.issueId) {
          expect(written.map((i: { id: string }) => i.id)).toContain(
            need.issueId
          )
        }
      }
    }
  })
})
