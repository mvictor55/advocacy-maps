import { ISSUES } from "../getStarted/issues"
import { BillForThread, threadOfBill } from "./threadOfBill"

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
