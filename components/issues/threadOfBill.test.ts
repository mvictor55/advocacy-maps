import { ISSUES } from "../getStarted/issues"
import { BillForThread, hostCommittee, threadOfBill } from "./threadOfBill"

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
    const heard = { id: "S867", hearingIds: ["hearing-5162"], history: [] }
    const read = readers([], { 5162: committee })
    expect(await threadOfBill(194, heard, read)).toEqual({
      href: `/issues/194/${issue.key}/5162/S867`,
      issueKey: issue.key,
      eventId: 5162,
      heard: "S867"
    })
    expect(read.bill).not.toHaveBeenCalled()
  })

  it("follows a later number back to the bill that was heard", async () => {
    const bills: BillForThread[] = [
      { id: "S3116", history: [line("Recommended new draft for S867")] },
      {
        id: "S867",
        hearingIds: ["hearing-5162"],
        history: [line("New draft substituted, see S3116")]
      }
    ]
    const later = {
      id: "S3141",
      history: [line("S3116, reprinted as amended")]
    }
    const found = await threadOfBill(
      194,
      later,
      readers(bills, { 5162: committee })
    )
    // Under the hearing, by the bill heard there: the thread's page takes it
    // from that bill to its own address.
    expect(found?.href).toBe(`/issues/194/${issue.key}/5162/S867`)
    expect(found?.heard).toBe("S867")
  })

  it("has none where no issue holds the hearing, or MAPLE has no record of it", async () => {
    const heard = {
      id: "H9",
      hearingIds: ["hearing-1", "hearing-2", "not-a-hearing"],
      history: []
    }
    expect(await threadOfBill(194, heard, readers([], { 1: "X99" }))).toBeNull()
  })

  it("does not place a bill at another session's hearing of a bill of its number", async () => {
    // The 194th's H78 as MAPLE's development data has it: its record names
    // the 2023 hearing of the 193rd's H78, held by the same committee.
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
    const stale = { id: "H78", hearingIds: ["hearing-4626"], history: [] }
    expect(await threadOfBill(194, stale, read(194))).toBeNull()

    // Its own session's hearing places it, whichever comes first.
    const both = {
      id: "H78",
      hearingIds: ["hearing-4626", "hearing-5114"],
      history: []
    }
    expect((await threadOfBill(194, both, read(194)))?.href).toBe(
      `/issues/194/${issue.key}/5114/H78`
    )
    const unsessioned = { id: "H9", hearingIds: ["hearing-77"], history: [] }
    expect((await threadOfBill(194, unsessioned, read(194)))?.eventId).toBe(77)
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
