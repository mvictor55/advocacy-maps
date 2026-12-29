import { ISSUES } from "../getStarted/issues"
import {
  BillForThread,
  hostCommittee,
  issueOfBill,
  keepsTopicTags,
  threadOfBill
} from "./threadOfBill"

// An issue and one of its committees, as the catalog has them.
const issue = ISSUES[0]
const committee = issue.committees[0]

const readers = (
  bills: BillForThread[],
  hearings: Record<number, string | null>
) => ({
  bill: jest.fn(async (id: string) => bills.find(b => b.id === id)),
  committeeOf: jest.fn(async (eventId: number) => hearings[eventId])
})

const line = (Action: string) => ({ Action })

describe("threadOfBill", () => {
  it("finds a heard bill's thread under its hearing", async () => {
    const heard = { id: "S9867", hearingIds: ["hearing-5162"], history: [] }
    const read = readers([], { 5162: committee })
    expect(await threadOfBill(194, heard, read)).toEqual({
      href: `/issues/194/${issue.key}/5162/S9867`,
      issueKey: issue.key,
      eventId: 5162,
      heard: "S9867"
    })
    expect(read.bill).not.toHaveBeenCalled()
  })

  it("follows a later number back to the bill that was heard", async () => {
    const bills: BillForThread[] = [
      { id: "S9116", history: [line("Recommended new draft for S9867")] },
      {
        id: "S9867",
        hearingIds: ["hearing-5162"],
        history: [line("New draft substituted, see S9116")]
      }
    ]
    const later = {
      id: "S9141",
      history: [line("S9116, reprinted as amended")]
    }
    const found = await threadOfBill(
      194,
      later,
      readers(bills, { 5162: committee })
    )
    // Under the hearing, by the bill heard there: the thread's page takes it
    // from that bill to its own address.
    expect(found?.href).toBe(`/issues/194/${issue.key}/5162/S9867`)
    expect(found?.heard).toBe("S9867")
  })

  it("has none where no issue holds the hearing, or MAPLE has no record of it", async () => {
    const heard = {
      id: "H9009",
      hearingIds: ["hearing-1", "hearing-2", "not-a-hearing"],
      history: []
    }
    expect(await threadOfBill(194, heard, readers([], { 1: "X99" }))).toBeNull()
  })

  it("does not place a bill at another session's hearing of a bill of its number", async () => {
    // The 194th's H9078 as MAPLE's development data has it: its record names
    // the 2023 hearing of the 193rd's H9078, held by the same committee.
    const hosts: Record<
      number,
      { CommitteeCode: string; GeneralCourtNumber?: number }
    > = {
      4626: { CommitteeCode: committee, GeneralCourtNumber: 193 },
      5114: { CommitteeCode: committee, GeneralCourtNumber: 194 },
      // A hearing with no session on record is taken as the bill's own.
      77: { CommitteeCode: committee }
    }
    const read = (court: number) => ({
      bill: jest.fn(async () => undefined),
      committeeOf: jest.fn(async (eventId: number) =>
        hostCommittee(court, hosts[eventId])
      )
    })
    const stale = { id: "H9078", hearingIds: ["hearing-4626"], history: [] }
    expect(await threadOfBill(194, stale, read(194))).toBeNull()

    // Its own session's hearing places it, whichever comes first.
    const both = {
      id: "H9078",
      hearingIds: ["hearing-4626", "hearing-5114"],
      history: []
    }
    expect((await threadOfBill(194, both, read(194)))?.href).toBe(
      `/issues/194/${issue.key}/5114/H9078`
    )
    const unsessioned = { id: "H9009", hearingIds: ["hearing-77"], history: [] }
    expect((await threadOfBill(194, unsessioned, read(194)))?.eventId).toBe(77)
  })

  describe("where a bill's record names the wrong hearings", () => {
    // The 194th's H9078 again: the hearings search has it on the agenda of
    // its own hearing, 5114, which its record does not name.
    const search = (found: Record<string, number[]>) =>
      jest.fn(async (billId: string) =>
        (found[billId] ?? []).map(eventId => ({
          eventId,
          committeeCode: committee
        }))
      )
    const stale = { id: "H9078", hearingIds: ["hearing-4626"], history: [] }

    it("finds the bill's hearing in the hearings search", async () => {
      const heardAt = search({ H9078: [5114] })
      // 4626 was another session's: no committee is given for it.
      const read = { ...readers([], {}), heardAt }
      expect(await threadOfBill(194, stale, read)).toEqual({
        href: `/issues/194/${issue.key}/5114/H9078`,
        issueKey: issue.key,
        eventId: 5114,
        heard: "H9078"
      })
      expect(heardAt).toHaveBeenCalledWith("H9078")
    })

    it("finds it for a later number of the bill too", async () => {
      const heardAt = search({ H9078: [5114] })
      const later = { id: "H9746", history: [line("New draft of H9078")] }
      const found = await threadOfBill(194, later, {
        ...readers([stale], {}),
        heardAt
      })
      expect(found?.href).toBe(`/issues/194/${issue.key}/5114/H9078`)
      expect(found?.heard).toBe("H9078")
      // A bill whose record names no hearing was not heard: nothing to ask.
      expect(heardAt.mock.calls).toEqual([["H9078"]])
    })

    it("has none where the search has no hearing of the session for it", async () => {
      const heardAt = search({})
      const read = { ...readers([], {}), heardAt }
      expect(await threadOfBill(194, stale, read)).toBeNull()
    })

    it("does not ask about a bill placed by its record, or heard where no issue holds the hearing", async () => {
      const heardAt = search({ S9867: [5114], H9009: [5114] })
      const heard = { id: "S9867", hearingIds: ["hearing-5162"], history: [] }
      const placed = await threadOfBill(194, heard, {
        ...readers([], { 5162: committee }),
        heardAt
      })
      expect(placed?.eventId).toBe(5162)

      // Its own session's hearing, of a committee no issue has.
      const unplaced = { id: "H9009", hearingIds: ["hearing-1"], history: [] }
      expect(
        await threadOfBill(194, unplaced, {
          ...readers([], { 1: "X99" }),
          heardAt
        })
      ).toBeNull()
      expect(heardAt).not.toHaveBeenCalled()
    })
  })

  it("reads a hearing's committee from its host, for the bill's session alone", () => {
    const host = { CommitteeCode: "J33", GeneralCourtNumber: 193 }
    expect(hostCommittee(193, host)).toBe("J33")
    expect(hostCommittee(194, host)).toBeUndefined()
    expect(hostCommittee(194, { GeneralCourtNumber: 194 })).toBeNull()
    expect(hostCommittee(194, { CommitteeCode: "J33" })).toBe("J33")
    expect(hostCommittee(194, undefined)).toBeNull()
  })

  it("does not follow a study order, or go round a pair that name each other", async () => {
    const bills: BillForThread[] = [
      { id: "H2", history: [line("Accompanied by H1")] }
    ]
    const bill = {
      id: "H1",
      history: [
        line("Accompanied a study order, see H50"),
        line("Accompanied by H2")
      ]
    }
    const read = readers(bills, {})
    expect(await threadOfBill(194, bill, read)).toBeNull()
    expect(read.bill.mock.calls.map(call => call[0])).toEqual(["H2"])
  })
})

describe("the issue a bill's page names, and its topic tags", () => {
  // A bill a committee of the issue has, one a committee under no issue
  // has, and that one's thread, found under the issue.
  const inIssue = { currentCommittee: { id: committee } }
  const elsewhere = { currentCommittee: { id: "NOT-A-COMMITTEE" } }
  const thread = {
    href: `/issues/194/${issue.key}/5114/H9078`,
    issueKey: issue.key,
    eventId: 5114,
    heard: "H9078"
  }

  it("names the thread's issue, or else that of the committee that has the bill", () => {
    expect(issueOfBill(inIssue, null)).toBe(issue.key)
    expect(issueOfBill(elsewhere, thread)).toBe(issue.key)
    expect(issueOfBill(elsewhere, null)).toBeNull()
    expect(issueOfBill({}, null)).toBeNull()
  })

  it("keeps the topic tags, whatever the bill, unless the issues stand in for them", () => {
    for (const flags of [
      { issuePages: false, issuesEverywhere: false },
      { issuePages: true, issuesEverywhere: false },
      // No issue is named on the page without issue pages.
      { issuePages: false, issuesEverywhere: true }
    ]) {
      expect(keepsTopicTags(flags, inIssue, null, false)).toBe(true)
      expect(keepsTopicTags(flags, elsewhere, thread, true)).toBe(true)
    }
  })

  it("where the issues stand in, leaves the tags out of a bill with an issue, and keeps them on one with none", () => {
    const flags = { issuePages: true, issuesEverywhere: true }
    // By its committee: known before the thread is read.
    expect(keepsTopicTags(flags, inIssue, null, false)).toBe(false)
    expect(keepsTopicTags(flags, inIssue, null, true)).toBe(false)
    // By its thread.
    expect(keepsTopicTags(flags, elsewhere, thread, true)).toBe(false)
    // With no issue: kept, but not shown until the thread has been read.
    expect(keepsTopicTags(flags, elsewhere, null, false)).toBe(false)
    expect(keepsTopicTags(flags, elsewhere, null, true)).toBe(true)
    expect(keepsTopicTags(flags, {}, null, true)).toBe(true)
  })
})
