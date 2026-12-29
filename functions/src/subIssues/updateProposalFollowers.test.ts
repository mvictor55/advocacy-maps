import { updateProposalFollowers } from "./updateProposalFollowers"
import { readLists } from "../shared/sortedBills/lists"
import { updateFollowers } from "./updateSubIssueFollowers"

/** A small stand-in for Firestore: documents by path, and the few ways the
 * two jobs read and write them. */
const mockStore = new Map<string, any>()
jest.mock("../firebase", () => {
  const pick = (data: any, path: string) =>
    path.split(".").reduce((at, key) => at?.[key], data)
  const ref = (path: string) => ({ path, id: path.split("/").pop() })
  const snap = (path: string) => ({
    id: path.split("/").pop(),
    ref: ref(path),
    exists: mockStore.has(path),
    data: () => mockStore.get(path),
    get: (field: string) => pick(mockStore.get(path), field)
  })
  const query = (paths: () => string[]) => {
    const q: any = {
      where: (field: string, op: string, value: any) =>
        query(() =>
          paths().filter(path => {
            const own = pick(mockStore.get(path), field)
            return op === ">=" ? own >= value : own < value
          })
        ),
      select: () => q,
      get: async () => ({ docs: paths().map(snap) })
    }
    return q
  }
  const keys = () => [...mockStore.keys()]
  let made = 0
  return {
    Timestamp: { now: () => "now" },
    db: {
      doc: ref,
      // The last argument can be which fields to read.
      getAll: async (...refs: { path?: string }[]) =>
        refs.flatMap(r => (r.path ? [snap(r.path)] : [])),
      collectionGroup: (name: string) =>
        query(() => keys().filter(k => k.split("/").at(-2) === name)),
      collection: (path: string) => ({
        ...query(() =>
          keys().filter(k => k.split("/").slice(0, -1).join("/") === path)
        ),
        doc: (id?: string) => ref(`${path}/${id ?? `new${made++}`}`)
      }),
      batch: () => {
        const writes: (() => void)[] = []
        const set = (r: any, data: any) =>
          writes.push(() => mockStore.set(r.path, data))
        return {
          set,
          create: set,
          update: (r: any, data: any) =>
            writes.push(() => {
              if (!mockStore.has(r.path)) throw new Error("NOT_FOUND")
              mockStore.set(r.path, { ...mockStore.get(r.path), ...data })
            }),
          delete: (r: any) => writes.push(() => mockStore.delete(r.path)),
          commit: async () => writes.forEach(write => write())
        }
      }
    }
  }
})

const subs = (uid: string) => `users/${uid}/activeTopicSubscriptions`
const feed = (uid: string) =>
  [...mockStore.entries()]
    .filter(([path]) => path.startsWith(`users/${uid}/userNotificationFeed/`))
    .map(([, doc]) => doc.notification)

/** A bill as MAPLE has it, with the actions the Legislature recorded. */
const file = (
  court: number,
  id: string,
  title: string,
  actions: string[] = [],
  committee?: string
) =>
  mockStore.set(`generalCourts/${court}/bills/${id}`, {
    id,
    content: { Title: title },
    history: actions.map(Action => ({ Action, Branch: "House", Date: null })),
    ...(committee ? { currentCommittee: { id: committee } } : {})
  })

const followBill = (uid: string, court: number, billId: string) =>
  mockStore.set(`${subs(uid)}/bill-${court}-${billId}`, {
    topicName: `bill-${court}-${billId}`,
    uid,
    billLookup: { billId, court },
    type: "bill"
  })

/** A proposal followed when it was H1 and its companion S1. */
const followProposal = (uid: string, court = 194, billIds = ["H1", "S1"]) => {
  billIds.forEach(id => followBill(uid, court, id))
  mockStore.set(`${subs(uid)}/thread-${court}-7000-H1`, {
    type: "thread",
    topicName: `thread-${court}-7000-H1`,
    uid,
    billIds,
    added: billIds,
    threadLookup: {
      court,
      issueId: "insurance",
      hearingId: 7000,
      billId: "H1",
      title: "An Act to insure old roofs"
    }
  })
}

/** The hearing that heard it, and H2 beside it. */
const followHearing = (uid: string, added = ["H1", "S1", "H2"]) => {
  added.forEach(id => followBill(uid, 194, id))
  mockStore.set(`${subs(uid)}/hearing-194-7000`, {
    type: "hearing",
    topicName: "hearing-194-7000",
    uid,
    billIds: ["H1", "S1", "H2"],
    added,
    hearingLookup: {
      court: 194,
      issueId: "insurance",
      hearingId: 7000,
      name: "Home Insurance",
      startsAt: 0
    }
  })
}

const PROPOSAL = `${subs("u1")}/thread-194-7000-H1`
const HEARING = `${subs("u1")}/hearing-194-7000`
const roofs = "An Act to insure old roofs"

describe("updateProposalFollowers", () => {
  // The job is behind the server-side switch (environment.ts).
  const original = process.env.ISSUE_UPDATES
  beforeEach(() => {
    process.env.ISSUE_UPDATES = "on"
    mockStore.clear()
    jest.spyOn(console, "log").mockImplementation(() => undefined)
    file(194, "H1", roofs, ["Accompanied a new draft, see H40"])
    file(194, "S1", "An Act insuring old roofs", ["Accompanied H1"])
    file(194, "H2", "An Act about ponds", ["Hearing scheduled for 05/12/2025"])
    file(194, "H40", "An Act to insure roofs of any age", ["New draft of H1"])
  })
  afterEach(() => {
    if (original === undefined) delete process.env.ISSUE_UPDATES
    else process.env.ISSUE_UPDATES = original
    jest.restoreAllMocks()
  })

  it.each([[undefined], ["off"], ["true"]])(
    "reads and writes nothing while ISSUE_UPDATES is %s",
    async value => {
      if (value === undefined) delete process.env.ISSUE_UPDATES
      else process.env.ISSUE_UPDATES = value
      // Everything the job would act on with the switch on.
      followProposal("u1")
      followHearing("u1")
      const { db } = require("../firebase")
      const reads = [
        jest.spyOn(db, "collectionGroup"),
        jest.spyOn(db, "collection"),
        jest.spyOn(db, "getAll")
      ]
      const before = new Map(mockStore)

      await updateProposalFollowers(194)

      expect(mockStore).toEqual(before)
      for (const read of reads) expect(read).not.toHaveBeenCalled()
    }
  )

  it("follows the number a proposal moved to, and tells its follower once", async () => {
    followProposal("u1")
    await updateProposalFollowers(194)

    expect(mockStore.get(`${subs("u1")}/bill-194-H40`)).toEqual({
      topicName: "bill-194-H40",
      uid: "u1",
      billLookup: { billId: "H40", court: 194 },
      type: "bill"
    })
    expect(mockStore.get(PROPOSAL)).toMatchObject({
      billIds: ["H1", "S1", "H40"],
      added: ["H1", "S1", "H40"],
      threadLookup: { title: roofs }
    })
    expect(feed("u1")).toEqual([
      {
        type: "newNumbers",
        group: "thread",
        header: roofs,
        bodyText: "",
        court: "194",
        path: "/issues/194/insurance/7000/H1",
        bills: [{ id: "H40", title: "An Act to insure roofs of any age" }],
        billCount: 1,
        timestamp: "now",
        delivered: false
      }
    ])

    // The next day there is nothing new to say.
    await updateProposalFollowers(194)
    expect(feed("u1")).toHaveLength(1)
  })

  it("follows a proposal through every number it took, in one notice", async () => {
    file(194, "H40", "An Act to insure roofs of any age", [
      "New draft of H1",
      "New draft substituted, see S50"
    ])
    file(194, "S50", "An Act to insure roofs", [
      "Reprinted, as amended, see S51"
    ])
    file(194, "S51", "An Act to insure roofs", [])
    followProposal("u1")
    await updateProposalFollowers(194)

    expect(mockStore.get(PROPOSAL).billIds).toEqual([
      "H1",
      "S1",
      "H40",
      "S50",
      "S51"
    ])
    expect(feed("u1")).toMatchObject([
      { bills: [{ id: "H40" }, { id: "S50" }, { id: "S51" }], billCount: 3 }
    ])
  })

  it("follows a proposal out of its conference committee", async () => {
    file(194, "H40", "An Act to insure roofs of any age", [
      "New draft of H1",
      "Committee of conference appointed - (Donahue-Gonzalez-Soter)",
      "Reported by H5350"
    ])
    file(194, "H5350", "An Act to insure every roof", ["Reported on H40"])
    followProposal("u1")
    await updateProposalFollowers(194)

    // Followed as a bill, so they hear what becomes of it.
    expect(mockStore.get(`${subs("u1")}/bill-194-H5350`)).toBeDefined()
    expect(feed("u1")).toMatchObject([
      { type: "newNumbers", bills: [{ id: "H40" }, { id: "H5350" }] }
    ])
  })

  it("leaves out the bills a new draft took in, and a bill folded into theirs", async () => {
    file(194, "H1", roofs, [
      "Accompanied by S36",
      "Accompanied a new draft, see H40"
    ])
    file(194, "S36", "An Act about gutters", ["Accompanied H1"])
    file(194, "H40", "An Act to insure roofs of any age", [
      "New draft of H1, H5 and S9"
    ])
    file(194, "H5", "An Act about sheds", ["Accompanied a new draft, see H40"])
    file(194, "S9", "An Act about barns", ["Accompanied a new draft, see H40"])
    followProposal("u1")
    await updateProposalFollowers(194)

    expect(mockStore.get(PROPOSAL).billIds).toEqual(["H1", "S1", "H40"])
    expect(feed("u1")).toMatchObject([{ bills: [{ id: "H40" }], billCount: 1 }])
  })

  it("does not send a follower on to a study order", async () => {
    file(194, "H1", roofs, [
      "Accompanied a study order, see H90",
      "Accompanied by H90"
    ])
    file(194, "H90", "Study Order", ["Accompanied by H1", "Accompanied by H7"])
    file(194, "H7", "An Act about bridges", [])
    followProposal("u1")
    const before = new Map(mockStore)
    await updateProposalFollowers(194)
    expect(mockStore).toEqual(before)
  })

  it("waits for a number MAPLE has no copy of yet", async () => {
    mockStore.delete("generalCourts/194/bills/H40")
    followProposal("u1")
    const before = new Map(mockStore)
    await updateProposalFollowers(194)
    expect(mockStore).toEqual(before)

    file(194, "H40", "An Act to insure roofs of any age", ["New draft of H1"])
    await updateProposalFollowers(194)
    expect(mockStore.get(PROPOSAL).billIds).toEqual(["H1", "S1", "H40"])
    expect(feed("u1")).toHaveLength(1)
  })

  it("tells a hearing's follower of the numbers its proposals moved to", async () => {
    followHearing("u1")
    await updateProposalFollowers(194)

    expect(mockStore.has(`${subs("u1")}/bill-194-H40`)).toBe(true)
    expect(mockStore.get(HEARING)).toMatchObject({
      billIds: ["H1", "S1", "H2", "H40"],
      added: ["H1", "S1", "H2", "H40"]
    })
    expect(feed("u1")).toMatchObject([
      {
        type: "newNumbers",
        group: "hearing",
        header: "Home Insurance",
        path: "/hearing/7000",
        bills: [{ id: "H40" }],
        billCount: 1
      }
    ])
  })

  it("tells someone who follows a proposal and its hearing once", async () => {
    followProposal("u1")
    // The proposal's bills were theirs already when they followed the hearing.
    followHearing("u1", ["H2"])
    await updateProposalFollowers(194)

    // Both have the number from now on, and the proposal brought it.
    expect(mockStore.get(PROPOSAL)).toMatchObject({
      billIds: ["H1", "S1", "H40"],
      added: ["H1", "S1", "H40"]
    })
    expect(mockStore.get(HEARING)).toMatchObject({
      billIds: ["H1", "S1", "H2", "H40"],
      added: ["H2"]
    })
    expect(feed("u1")).toMatchObject([{ group: "thread", billCount: 1 }])

    await updateProposalFollowers(194)
    expect(feed("u1")).toHaveLength(1)
  })

  it("still tells a hearing's follower of another proposal's number", async () => {
    file(194, "H2", "An Act about ponds", ["Accompanied a new draft, see S60"])
    file(194, "S60", "An Act about ponds and lakes", ["New draft of H2"])
    followProposal("u1")
    followHearing("u1", ["H2"])
    await updateProposalFollowers(194)

    expect(feed("u1")).toHaveLength(2)
    expect(feed("u1")).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          group: "thread",
          bills: [expect.objectContaining({ id: "H40" })]
        }),
        expect.objectContaining({
          group: "hearing",
          bills: [expect.objectContaining({ id: "S60" })]
        })
      ])
    )
  })

  it("tells them of a number they follow already, and leaves it theirs", async () => {
    followProposal("u1")
    followBill("u1", 194, "H40")
    await updateProposalFollowers(194)
    expect(mockStore.get(PROPOSAL)).toMatchObject({
      billIds: ["H1", "S1", "H40"],
      added: ["H1", "S1"]
    })
    expect(feed("u1")).toHaveLength(1)
  })

  it("brings each follower up to date from where their own record stands", async () => {
    followProposal("u1")
    // This one opened the page yesterday, and has the number.
    followProposal("u2", 194, ["H1", "S1", "H40"])
    await updateProposalFollowers(194)
    expect(feed("u1")).toHaveLength(1)
    expect(feed("u2")).toHaveLength(0)
  })

  it("leaves another session's records alone", async () => {
    followProposal("u1", 193)
    const before = new Map(mockStore)
    await updateProposalFollowers(194)
    expect(mockStore).toEqual(before)
  })

  describe("beside a followed sub-issue", () => {
    // Home insurance, and the title of a bill sorted there last session.
    const SUB_ISSUE = `${subs("u1")}/sub-issue-195-5372`
    const { title } = readLists(194).find(b => b.place?.part === 5372)!
    beforeEach(() => {
      mockStore.set(SUB_ISSUE, {
        type: "subIssue",
        topicName: "sub-issue-195-5372",
        uid: "u1",
        billIds: [],
        added: [],
        subIssueLookup: {
          court: 195,
          issueId: "insurance",
          subIssueId: 5372,
          name: "Home insurance"
        }
      })
      file(195, "H1", "An Act about roof repairs", [
        "Accompanied a new draft, see H40"
      ])
      followProposal("u1", 195, ["H1"])
    })

    it("says once what both gained on one morning", async () => {
      // The new draft is filed under last session's title.
      file(195, "H40", title, ["New draft of H1"])
      await updateFollowers(195)
      await updateProposalFollowers(195)

      expect(mockStore.get(SUB_ISSUE).billIds).toEqual(["H40"])
      expect(mockStore.get(`${subs("u1")}/thread-195-7000-H1`)).toMatchObject({
        billIds: ["H1", "H40"],
        added: ["H1"]
      })
      expect(feed("u1")).toMatchObject([{ type: "subIssue", change: "added" }])
    })

    it("says once what the sub-issue is given on a later morning", async () => {
      file(195, "H40", "An Act insuring old roofs", ["New draft of H1"])
      await updateFollowers(195)
      await updateProposalFollowers(195)
      expect(feed("u1")).toMatchObject([{ type: "newNumbers" }])

      // Its title is put right, and is one MAPLE knows.
      file(195, "H40", title, ["New draft of H1"])
      await updateFollowers(195)
      await updateProposalFollowers(195)
      expect(mockStore.get(SUB_ISSUE).billIds).toEqual(["H40"])
      expect(feed("u1")).toHaveLength(1)
    })
  })
})
