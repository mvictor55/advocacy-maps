import { cosignedAuthor, noticesByReader } from "./publishNotifications"
import { TestimonySubmissionNotification } from "./types"

jest.mock("firebase-admin/firestore", () => ({ getFirestore: () => ({}) }))
jest.mock("../firebase", () => ({
  Timestamp: { now: () => "now", fromMillis: (ms: number) => ms }
}))

/** Bob co-signs Ana's testimony on H1. */
const cosign = (more: object = {}) =>
  ({
    type: "testimony",
    billCourt: "194",
    billId: "H1",
    billName: "An Act to insure old roofs",
    userId: "bob",
    userRole: "user",
    testimonyId: "t2",
    testimonyUser: "Bob",
    testimonyPosition: "endorse",
    testimonyContent: "",
    testimonyVersion: 1,
    cosignOf: { authorName: "Ana", content: "Pass it.", authorUid: "ana" },
    updateTime: "now",
    ...more
  } as unknown as TestimonySubmissionNotification)

const matches = (users: ReturnType<typeof noticesByReader>, uid: string) =>
  users[uid]?.map(({ notification: n }) => [
    n.isAuthorMatch ?? false,
    n.isBillMatch,
    n.isUserMatch
  ])

describe("who is told of a cosign", () => {
  beforeEach(() => (process.env.BILL_COSIGNS = "on"))
  afterEach(() => {
    delete process.env.BILL_COSIGNS
  })

  it("tells the author, who follows nothing", () => {
    const users = noticesByReader(cosign(), [])
    expect(Object.keys(users)).toEqual(["ana"])
    expect(matches(users, "ana")).toEqual([[true, false, false]])
    expect(users.ana[0].uid).toBe("ana")
  })

  it("tells an author who follows the bill and the signer once", () => {
    const users = noticesByReader(cosign(), [
      { uid: "ana", type: "bill" },
      { uid: "ana", type: "testimony" },
      { uid: "cy", type: "bill" }
    ])
    expect(matches(users, "ana")).toEqual([[true, true, true]])
    expect(matches(users, "cy")).toEqual([[false, true, false]])
  })

  it("does not tell the signer of their own", () => {
    const users = noticesByReader(cosign(), [{ uid: "bob", type: "bill" }])
    expect(users).not.toHaveProperty("bob")
  })

  it("tells nobody more of plain testimony, or of a conference's", () => {
    expect(cosignedAuthor(cosign({ cosignOf: null }))).toBeNull()
    expect(cosignedAuthor(cosign({ conferenceId: "phones" }))).toBeNull()
    expect(cosignedAuthor(cosign({ ballotQuestionId: "25-1" }))).toBeNull()
  })

  it("does nothing where cosigning a bill's testimony is off", () => {
    delete process.env.BILL_COSIGNS
    expect(noticesByReader(cosign(), [])).toEqual({})
  })
})
