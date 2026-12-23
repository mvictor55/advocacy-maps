import {
  catchUpThread,
  followThread,
  ThreadRef,
  threadTopicName,
  unfollowThread
} from "./FollowingQueries"

// The reader's subscriptions, by topic name: what the database would hold.
let store: Record<string, Record<string, unknown>>

jest.mock("../firebase", () => ({ firestore: {} }))
jest.mock("firebase/firestore", () => ({
  collection: jest.fn(() => ({})),
  doc: jest.fn((_collection: unknown, name: string) => ({ name })),
  getDoc: jest.fn(async (ref: { name: string }) => ({
    exists: () => ref.name in store,
    data: () => store[ref.name]
  })),
  setDoc: jest.fn(
    async (ref: { name: string }, data: Record<string, unknown>) => {
      store[ref.name] = data
    }
  ),
  deleteDoc: jest.fn(async (ref: { name: string }) => {
    delete store[ref.name]
  })
}))

const thread: ThreadRef = {
  court: 194,
  issueId: "health-costs",
  hearingId: 5162,
  billId: "S867",
  title: "An Act relative to primary care for you",
  billIds: ["S867", "S3116"]
}
const topic = threadTopicName(thread)

beforeEach(() => {
  store = {}
})

describe("following a thread", () => {
  it("follows each of its bill numbers, and records the thread", async () => {
    await followThread("u1", thread)
    expect(Object.keys(store).sort()).toEqual([
      "bill-194-S3116",
      "bill-194-S867",
      "thread-194-5162-S867"
    ])
    expect(store["bill-194-S867"]).toMatchObject({
      type: "bill",
      billLookup: { billId: "S867", court: 194 }
    })
    expect(store[topic]).toMatchObject({
      type: "thread",
      topicName: topic,
      uid: "u1",
      threadLookup: {
        issueId: "health-costs",
        hearingId: 5162,
        billId: "S867"
      },
      billIds: ["S867", "S3116"],
      added: ["S867", "S3116"]
    })
  })

  it("leaves a number the reader already followed as theirs when the thread is unfollowed", async () => {
    store["bill-194-S867"] = { type: "bill" }
    await followThread("u1", thread)
    expect(store[topic].added).toEqual(["S3116"])

    await unfollowThread("u1", thread)
    expect(Object.keys(store)).toEqual(["bill-194-S867"])
  })

  it("adds the numbers a followed thread has moved to, and says which", async () => {
    await followThread("u1", thread)
    const moved = { ...thread, billIds: [...thread.billIds, "S3141"] }
    expect(await catchUpThread("u1", moved)).toEqual(["S3141"])
    expect(store["bill-194-S3141"]).toMatchObject({ type: "bill" })
    expect(store[topic]).toMatchObject({
      billIds: ["S867", "S3116", "S3141"],
      added: ["S867", "S3116", "S3141"]
    })
    // Nothing more to add the next time.
    expect(await catchUpThread("u1", moved)).toEqual([])
  })

  it("does nothing for a thread that isn't followed, or a reader who isn't signed in", async () => {
    expect(await catchUpThread("u1", thread)).toEqual([])
    await followThread(undefined, thread)
    await unfollowThread(undefined, thread)
    expect(store).toEqual({})
  })
})
