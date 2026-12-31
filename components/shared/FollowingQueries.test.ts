import {
  catchUpSubIssue,
  catchUpThread,
  followsThread,
  followSubIssue,
  followThread,
  SubIssueRef,
  ThreadRef,
  threadTopicName,
  threadTopicOf,
  unfollowSubIssue,
  unfollowThread,
  unfollowThreads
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
  }),
  query: jest.fn(),
  where: jest.fn(),
  onSnapshot: jest.fn(),
  getDocs: jest.fn(async () => ({
    docs: Object.entries(store).map(([id, data]) => ({ id, data: () => data }))
  })),
  writeBatch: jest.fn(() => {
    const writes: (() => void)[] = []
    return {
      set: (ref: { name: string }, data: Record<string, unknown>) =>
        writes.push(() => (store[ref.name] = data)),
      delete: (ref: { name: string }) =>
        writes.push(() => delete store[ref.name]),
      commit: async () => writes.forEach(write => write())
    }
  })
}))

const thread: ThreadRef = {
  court: 194,
  billId: "S867",
  title: "An Act relative to primary care for you",
  own: ["S867"],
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
      "thread-194-S867"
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
        court: 194,
        billId: "S867",
        title: "An Act relative to primary care for you"
      },
      billIds: ["S867", "S3116"],
      added: ["S867", "S3116"]
    })
  })

  it("leaves a number the reader already followed as theirs when the thread is unfollowed", async () => {
    store["bill-194-S867"] = { type: "bill" }
    await followThread("u1", thread)
    expect(store[topic].added).toEqual(["S3116"])

    await unfollowThread("u1", { court: 194, topicName: topic })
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
    await unfollowThread(undefined, { court: 194, topicName: topic })
    expect(store).toEqual({})
  })
})

describe("a proposal followed before each had one address", () => {
  // Its topic is named by a hearing and by one of its bills, not the first.
  const old = "thread-194-5162-S867"
  const now = { ...thread, billId: "H12", own: ["H12", "S867"] }

  beforeEach(() => {
    store[old] = {
      type: "thread",
      topicName: old,
      uid: "u1",
      threadLookup: {
        court: 194,
        issueId: "health-costs",
        hearingId: 5162,
        billId: "S867"
      },
      billIds: ["S867"],
      added: ["S867"]
    }
    store["bill-194-S867"] = { type: "bill" }
  })

  it("is found by any of its bills, and stays under its own topic", async () => {
    expect(await threadTopicOf("u1", now)).toBe(old)
    expect(await followsThread("u1", now, "S3116")).toBe(true)
    expect(await catchUpThread("u1", now, old)).toEqual(["S3116"])
    expect(Object.keys(store).sort()).toEqual([
      "bill-194-S3116",
      "bill-194-S867",
      old
    ])
    await unfollowThread("u1", { court: 194, topicName: old })
    expect(store).toEqual({})
  })

  it("is not taken for another proposal, or another session's", async () => {
    const other = { ...now, own: ["H12"] }
    expect(await threadTopicOf("u1", other)).toBe("thread-194-H12")
    expect(await threadTopicOf("u1", { ...now, court: 195 })).toBe(
      "thread-195-H12"
    )
    expect(await threadTopicOf(undefined, now)).toBe("thread-194-H12")
  })
})

describe("a proposal that went into the one on the page", () => {
  // S867 went into H40, and its followers were moved along.
  const into: ThreadRef = {
    court: 194,
    billId: "H40",
    title: "An Act about many things",
    own: ["H40"],
    billIds: ["H40"]
  }
  const moved = { ...thread, billIds: ["S867", "H40"] }

  it("is followed there too, and left as it is", async () => {
    await followThread("u1", moved)
    expect(await threadTopicOf("u1", into)).toBe(topic)
    expect(await followsThread("u1", into, "H40")).toBe(true)

    const later = { ...into, billIds: ["H40", "S90"] }
    expect(await catchUpThread("u1", later, topic)).toEqual([])
    expect(store[topic].billIds).toEqual(["S867", "H40"])
  })

  it("is unfollowed there with all the others that went into it", async () => {
    await followThread("u1", moved)
    await followThread("u1", {
      ...thread,
      billId: "H2",
      own: ["H2"],
      billIds: ["H2", "H40"]
    })
    store["bill-194-H7"] = { type: "bill" }
    await unfollowThreads("u1", into)
    expect(Object.keys(store)).toEqual(["bill-194-H7"])
  })

  it("comes after the reader's own record of the one on the page", async () => {
    await followThread("u1", moved)
    await followThread("u1", into)
    expect(await threadTopicOf("u1", into)).toBe("thread-194-H40")
  })
})

describe("following a sub-issue", () => {
  const roofs: SubIssueRef = {
    court: 195,
    issueId: "insurance",
    subIssueId: 5372,
    name: "Home insurance",
    billIds: []
  }
  const care: SubIssueRef = {
    court: 194,
    issueId: "health-costs",
    subIssueId: 5162,
    name: "Primary care",
    billIds: ["S867", "S3116", "H1393"]
  }
  const followed = () => Object.keys(store).sort()

  it("keeps a bill the reader followed on their own", async () => {
    store["bill-194-H1393"] = { type: "bill" }
    await followSubIssue("u1", care)
    await unfollowSubIssue("u1", care)
    expect(followed()).toEqual(["bill-194-H1393"])
  })

  it("keeps the sub-issue's bills when a proposal in it is unfollowed", async () => {
    await followThread("u1", thread)
    await followSubIssue("u1", care)
    expect(store["sub-issue-194-5162"].added).toEqual(["H1393"])

    await unfollowThread("u1", { court: 194, topicName: topic })
    expect(followed()).toEqual([
      "bill-194-H1393",
      "bill-194-S3116",
      "bill-194-S867",
      "sub-issue-194-5162"
    ])
    // They are the sub-issue's now, so they go when it does.
    await unfollowSubIssue("u1", care)
    expect(followed()).toEqual([])
  })

  it("keeps a proposal's bills when its sub-issue is unfollowed", async () => {
    await followSubIssue("u1", care)
    await followThread("u1", thread)
    await unfollowSubIssue("u1", care)
    expect(followed()).toEqual([
      "bill-194-S3116",
      "bill-194-S867",
      "thread-194-S867"
    ])
  })

  it("can be followed with no bills, and gains them as they come", async () => {
    await followSubIssue("u1", roofs)
    expect(followed()).toEqual(["sub-issue-195-5372"])
    expect(store["sub-issue-195-5372"]).toEqual({
      type: "subIssue",
      topicName: "sub-issue-195-5372",
      uid: "u1",
      subIssueLookup: {
        court: 195,
        issueId: "insurance",
        subIssueId: 5372,
        name: "Home insurance"
      },
      billIds: [],
      added: []
    })
    expect(await catchUpSubIssue("u1", { ...roofs, billIds: ["H1"] })).toEqual([
      "H1"
    ])
    expect(store).toHaveProperty("bill-195-H1")
    await unfollowSubIssue("u1", roofs)
    expect(store).toEqual({})
  })
})

describe("whether someone follows a proposal already", () => {
  const follows = () => followsThread("u1", thread, "S3116")

  it("does through the proposal, or a sub-issue that holds its number now", async () => {
    store = {}
    expect(await follows()).toBe(false)
    await followThread("u1", thread)
    expect(await follows()).toBe(true)
    store = {
      "sub-issue-194-5162": {
        type: "subIssue",
        subIssueLookup: { court: 194 },
        billIds: ["S867", "S3116"]
      }
    }
    expect(await follows()).toBe(true)
  })

  it("does not through one of its numbers, or another session's", async () => {
    store = {
      "bill-194-S3116": { type: "bill" },
      "sub-issue-193-4000": {
        type: "subIssue",
        subIssueLookup: { court: 193 },
        billIds: ["S3116"]
      }
    }
    expect(await follows()).toBe(false)
  })

  it("asks nothing for someone signed out", async () => {
    expect(await followsThread(undefined, thread, "S3116")).toBe(false)
  })
})
