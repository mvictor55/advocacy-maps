import type { GroupRecord } from "./FollowingQueries"
import { billsThrough, followedThrough } from "./useFollowedGroups"

jest.mock("../firebase", () => ({ firestore: {} }))
jest.mock("../auth", () => ({ useAuth: () => ({ user: null }) }))

const hearing = {
  type: "hearing",
  topicName: "hearing-194-1",
  uid: "u1",
  billIds: ["H1", "H2", "S9"],
  added: ["H1", "H2"],
  hearingLookup: {
    court: 194,
    issueId: "housing",
    hearingId: 1,
    name: "Zoning & Chapter 40B",
    startsAt: 0
  }
} as GroupRecord
const thread = {
  type: "thread",
  topicName: "thread-194-1-H2",
  uid: "u1",
  billIds: ["H2"],
  added: [],
  threadLookup: {
    court: 194,
    issueId: "housing",
    hearingId: 1,
    billId: "H2",
    title: "An Act relative to ponds"
  }
} as unknown as GroupRecord

const subIssue = {
  type: "subIssue",
  topicName: "sub-issue-195-7",
  uid: "u1",
  billIds: ["H1"],
  added: ["H1"],
  subIssueLookup: {
    court: 195,
    issueId: "housing",
    subIssueId: 7,
    name: "Zoning"
  }
} as GroupRecord

describe("the groups a reader follows", () => {
  it("keeps one session's bills from another's of the same number", () => {
    const both = [hearing, subIssue]
    expect(followedThrough(both, 195, "H1")).toBe("Zoning")
    expect(followedThrough(both, 194, "H1")).toBe("Zoning & Chapter 40B")
  })

  it("tells the bills that came with one from the reader's own", () => {
    expect([...billsThrough([hearing, thread])]).toEqual([
      "bill-194-H1",
      "bill-194-H2"
    ])
  })

  it("names what brought a bill, the proposal before its hearing", () => {
    const through = (id: string) => followedThrough([hearing, thread], 194, id)
    expect(through("H1")).toBe("Zoning & Chapter 40B")
    expect(through("H2")).toBe("An Act relative to ponds")
    // Held by the hearing, and followed before it on its own.
    expect(through("S9")).toBeNull()
    expect(followedThrough([hearing], 193, "H1")).toBeNull()
  })
})
