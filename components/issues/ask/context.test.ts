import { getBill } from "../../db/bills"
import { loadIssuePage } from "../load"
import type { IssueBill, IssuePageProps } from "../types"
import {
  buildMessages,
  buildRecords,
  loadRecords,
  systemPrompt
} from "./context"

jest.mock("../../db/bills", () => ({ getBill: jest.fn() }))
jest.mock("../../db/events", () => ({ timeZone: "America/New_York" }))
jest.mock("../load", () => ({ loadIssuePage: jest.fn() }))

const bill = (id: string, over: Partial<IssueBill> = {}): IssueBill => ({
  id,
  court: 194,
  title: `An Act about ${id}`,
  counts: { total: 0, endorse: 0, neutral: 0, oppose: 0 },
  latestAction: null,
  outcome: null,
  continuedIn: null,
  ...over
})

const page: IssuePageProps = {
  issue: {
    id: "ponds",
    court: 194,
    name: "Ponds",
    description: "Bills about ponds."
  },
  subIssues: [
    {
      id: "pond-safety",
      name: "Pond Safety",
      hearing: {
        id: "hearing-1",
        eventId: 1,
        startsAt: Date.UTC(2025, 4, 12, 16),
        committeeName: "Joint Committee on Ponds",
        transcripts: [{ video: 1, transcriptionId: "tr-1" }]
      },
      groups: [
        {
          title: "An Act about S20",
          bills: [
            bill("S20", {
              counts: { total: 3, endorse: 2, neutral: 0, oppose: 1 },
              latestAction: {
                date: "2026-06-18T00:00:00",
                branch: "Senate",
                action: "New draft substituted, see S77"
              },
              outcome: "continued",
              continuedIn: "S77"
            }),
            bill("H30", { counts: null })
          ]
        }
      ],
      billCount: 2,
      testimonyCount: 3,
      conferences: [
        { court: 194, id: "pond-act", name: "Pond Act", status: "appointed" }
      ]
    }
  ]
}

describe("buildRecords", () => {
  const text = buildRecords({
    page,
    summaries: { S20: "  Requires fences\n around ponds. " }
  })

  it("names the issue, each hearing and its conference", () => {
    expect(text).toContain("# Ponds (194th General Court of Massachusetts)")
    expect(text).toContain(
      "These 2 bills were heard together by the Joint Committee on Ponds on 2025-05-12."
    )
    expect(text).toContain('a conference committee, "Pond Act"')
  })

  it("points to the page's search where a hearing has a transcript", () => {
    expect(text).toContain("The page has a search box over the hearing's")
    const without = buildRecords({
      page: {
        ...page,
        subIssues: page.subIssues.map(s => ({
          ...s,
          hearing: { ...s.hearing!, transcripts: [] }
        }))
      },
      summaries: {}
    })
    expect(without).not.toContain("search box")
  })

  it("asks for plain text, which is all the page shows", () => {
    expect(systemPrompt("Ponds")).toContain("Plain text only")
  })

  it("gives each bill a tag, its standing, the legislature's wording and its testimony", () => {
    expect(text).toContain("[S.20] An Act about S20")
    expect(text).toContain(
      "Standing (MAPLE's reading of the latest action): Continued in another bill, S.77"
    )
    expect(text).toContain(
      "Latest action (the Legislature's wording), 2026-06-18: New draft substituted, see S77"
    )
    expect(text).toContain(
      "Testimony on MAPLE: 3 (2 endorse, 0 neutral, 1 oppose)."
    )
  })

  it("says a summary was written by AI, on one line", () => {
    expect(text).toContain(
      "Summary (written by AI from the bill's text): Requires fences around ponds."
    )
  })

  it("says where MAPLE has no record of a bill, and gives it no summary", () => {
    const h30 = text.slice(text.indexOf("[H.30]"))
    expect(h30).toContain("MAPLE has no record of this bill yet.")
    expect(h30).not.toContain("Summary")
  })
})

describe("buildMessages", () => {
  it("puts the rules and records first, then earlier turns, then the question", () => {
    const messages = buildMessages(
      { page, summaries: {} },
      "Which bills moved?",
      [{ q: "Earlier?", a: "Yes [S.20]." }]
    )
    expect(messages.map(m => m.role)).toEqual([
      "system",
      "user",
      "assistant",
      "user"
    ])
    expect(messages[0].content).toContain(systemPrompt("Ponds"))
    expect(messages[0].content).toContain("[S.20] An Act about S20")
    expect(messages[3].content).toBe("Question: Which bills moved?")
  })

  it("tells the model what to say it is", () => {
    expect(systemPrompt("Ponds")).toContain("Claude, made by Anthropic")
    expect(systemPrompt("Ponds", "an open model")).toContain("(an open model)")
  })
})

describe("loadRecords", () => {
  it("is null for an issue that isn't written", async () => {
    ;(loadIssuePage as jest.Mock).mockResolvedValue(null)
    expect(await loadRecords(194, "rivers")).toBeNull()
  })

  it("reads each bill's summary where it has one", async () => {
    ;(loadIssuePage as jest.Mock).mockResolvedValue(page)
    ;(getBill as jest.Mock).mockImplementation(async (_court, id) =>
      id === "S20" ? { summary: "Requires fences." } : undefined
    )
    expect((await loadRecords(194, "ponds"))!.summaries).toEqual({
      S20: "Requires fences."
    })
  })
})
