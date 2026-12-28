import {
  alertTestifiers,
  alertTestifiersOfBillChanges
} from "./alertTestifiersOfBillChanges"

/** A small stand-in for Firestore: documents by path, and the few ways the
 * function reads and writes them. */
const mockStore = new Map<string, any>()
jest.mock("../firebase", () => {
  const ref = (path: string) => ({
    path,
    create: async (data: any) => {
      if (mockStore.has(path))
        throw Object.assign(new Error("ALREADY_EXISTS"), { code: 6 })
      mockStore.set(path, data)
    }
  })
  const snap = (path: string) => ({
    id: path.split("/").pop(),
    exists: mockStore.has(path),
    data: () => mockStore.get(path)
  })
  const query = (paths: () => string[]) => {
    const q: any = {
      where: (field: string, _op: string, value: unknown) =>
        query(() =>
          paths().filter(path => mockStore.get(path)[field] === value)
        ),
      orderBy: () => q,
      select: () => q,
      get: async () => ({ docs: paths().map(snap) })
    }
    return q
  }
  return {
    Timestamp: { now: () => "now" },
    db: {
      doc: ref,
      // The last argument can be which fields to read.
      getAll: async (...refs: { path?: string }[]) =>
        refs.flatMap(r => (r.path ? [snap(r.path)] : [])),
      collectionGroup: (name: string) =>
        query(() =>
          [...mockStore.keys()].filter(k => k.split("/").at(-2) === name)
        )
    }
  }
})

const now = new Date("2026-03-10T15:00:00Z")
const roofs = "An Act to insure old roofs"

const line = (Action: string, Date = "2026-03-09T00:00:00") => ({
  Date,
  Branch: "House",
  Action
})
const referred = line(
  "Referred to the committee on Financial Services",
  "2025-02-27T00:00:00"
)
const heard = line(
  "Hearing scheduled for 05/12/2025 from 01:00 PM-05:00 PM in A-1",
  "2025-05-01T00:00:00"
)
const draft = line("Accompanied a new draft, see H40")

const bill = (history: ReturnType<typeof line>[], Title = roofs) => ({
  id: "H1",
  content: { Title },
  history
})

let testimonies = 0
/** Published testimony by a person on a bill. */
const testify = (uid: string, more: object = {}, billId = "H1", court = 194) =>
  mockStore.set(`users/${uid}/publishedTestimony/t${testimonies++}`, {
    authorUid: uid,
    billId,
    court,
    ...more
  })

const follow = (uid: string, billId = "H1") =>
  mockStore.set(`users/${uid}/activeTopicSubscriptions/bill-194-${billId}`, {
    topicName: `bill-194-${billId}`,
    uid,
    type: "bill"
  })

const feed = (uid: string) =>
  [...mockStore.entries()]
    .filter(([path]) => path.startsWith(`users/${uid}/userNotificationFeed/`))
    .map(([path, doc]) => ({ id: path.split("/").pop(), ...doc.notification }))

/** The Legislature adds lines to H1's history, and MAPLE reads them. */
const scrape = (
  added: ReturnType<typeof line>[],
  had: ReturnType<typeof line>[] = [referred, heard]
) => alertTestifiers("194", "H1", bill(had), bill([...had, ...added]), now)

describe("alertTestifiersOfBillChanges", () => {
  // The alerts are behind a server-side switch (environment.ts).
  const original = process.env.BILL_CHANGE_ALERTS
  beforeEach(() => {
    process.env.BILL_CHANGE_ALERTS = "on"
    mockStore.clear()
    jest.spyOn(console, "log").mockImplementation(() => undefined)
    mockStore.set("generalCourts/194/bills/H40", {
      id: "H40",
      content: { Title: "An Act to insure roofs of any age" },
      history: [line("New draft of H1")]
    })
    testify("ana")
  })
  afterEach(() => {
    if (original === undefined) delete process.env.BILL_CHANGE_ALERTS
    else process.env.BILL_CHANGE_ALERTS = original
    jest.restoreAllMocks()
    jest.useRealTimers()
  })

  it("tells a person who testified that the bill has a new number", async () => {
    await scrape([draft])
    expect(
      mockStore.get("users/ana/userNotificationFeed/billChange-194-H1-to-H40")
    ).toEqual({
      uid: "ana",
      notification: {
        type: "billChange",
        billChange: "newNumber",
        header: roofs,
        billId: "H1",
        court: "194",
        subheader: "House",
        bodyText: "Accompanied a new draft, see H40",
        newBillId: "H40",
        newBillTitle: "An Act to insure roofs of any age",
        timestamp: "now",
        delivered: false
      },
      createdAt: "now"
    })
  })

  it("names a number MAPLE has no copy of yet, without a title", async () => {
    mockStore.delete("generalCourts/194/bills/H40")
    await scrape([draft])
    expect(feed("ana")).toMatchObject([
      { billChange: "newNumber", newBillId: "H40", newBillTitle: null }
    ])
  })

  it.each([
    [
      "favorable",
      "Bill reported favorably by committee and referred to the committee on House Ways and Means"
    ],
    ["adverse", "Committee recommended ought NOT to pass"],
    ["study", "Accompanied a study order, see H90"]
  ])("tells them of a %s report", async (billChange, action) => {
    await scrape([line(action)])
    expect(feed("ana")).toMatchObject([
      {
        id: `billChange-194-H1-${billChange}-2026-03-09`,
        billChange,
        bodyText: action,
        newBillId: null,
        newBillTitle: null
      }
    ])
  })

  it("says study where the number it was sent to is a study order", async () => {
    mockStore.set("generalCourts/194/bills/H90", {
      id: "H90",
      content: { Title: "Study Order" },
      history: [line("Accompanied by H1")]
    })
    await scrape([line("Accompanied H90")])
    expect(feed("ana")).toMatchObject([
      { billChange: "study", newBillId: null }
    ])
  })

  it("tells each person once, however much they wrote", async () => {
    testify("ana")
    testify("ben", { cosignOfId: "t0" })
    await scrape([draft])
    expect(feed("ana")).toHaveLength(1)
    expect(feed("ben")).toHaveLength(1)
  })

  it("tells them once, however often the bill is written", async () => {
    await scrape([draft])
    await scrape([draft])
    // Nor when the line reads as new again beside a later one.
    await scrape(
      [draft, line("Read second and ordered to a third reading")],
      [referred]
    )
    expect(feed("ana")).toHaveLength(1)
  })

  it("leaves out someone who follows the bill", async () => {
    testify("ben")
    follow("ben")
    // Following another bill is not following this one.
    follow("ana", "H2")
    await scrape([draft])
    expect(feed("ben")).toEqual([])
    expect(feed("ana")).toHaveLength(1)
  })

  it("tells only those who testified on this bill, this session", async () => {
    mockStore.clear()
    testify("ben", {}, "H2")
    testify("cal", {}, "H1", 193)
    testify("dee", { ballotQuestionId: "25-14" })
    testify("eve", { conferenceId: "H1-S2" })
    await scrape([draft])
    for (const uid of ["ben", "cal", "dee", "eve"])
      expect(feed(uid)).toEqual([])
  })

  it("says nothing of any other line", async () => {
    await scrape([
      line("Reporting date extended to Wednesday, March 18, 2026"),
      line("Read second and ordered to a third reading")
    ])
    expect(feed("ana")).toEqual([])
  })

  describe("what happened before it was switched on", () => {
    const { db } = require("../firebase")

    it("is not told when MAPLE first reads a bill", async () => {
      const reads = jest.spyOn(db, "collectionGroup")
      await alertTestifiersOfBillChanges.run({
        data: {
          before: { exists: false, data: () => undefined },
          after: { exists: true, data: () => bill([referred, heard, draft]) }
        },
        params: { court: "194", billId: "H1" }
      } as any)
      expect(feed("ana")).toEqual([])
      expect(reads).not.toHaveBeenCalled()
    })

    it("is not told when a history comes back after a day it could not be read", async () => {
      await alertTestifiers(
        "194",
        "H1",
        bill([]),
        bill([referred, heard, draft]),
        now
      )
      expect(feed("ana")).toEqual([])
    })

    it("is not told when an old line is added", async () => {
      await scrape([
        line("Accompanied a new draft, see H40", "2025-11-03T00:00:00")
      ])
      expect(feed("ana")).toEqual([])
    })

    it("is not told when a line is only reworded", async () => {
      await alertTestifiers(
        "194",
        "H1",
        bill([referred, heard, line("Accompanied a new draft")]),
        bill([referred, heard, draft]),
        now
      )
      expect(feed("ana")).toEqual([])
    })

    it("is not told when the bill is written with the same history", async () => {
      await alertTestifiers(
        "194",
        "H1",
        bill([referred, heard, draft]),
        bill([referred, heard, draft]),
        now
      )
      expect(feed("ana")).toEqual([])
    })
  })

  it("runs on a bill's write", async () => {
    // The day the lines of these tests are news.
    jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate"], now })
    await alertTestifiersOfBillChanges.run({
      data: {
        before: { exists: true, data: () => bill([referred, heard]) },
        after: { exists: true, data: () => bill([referred, heard, draft]) }
      },
      params: { court: "194", billId: "H1" }
    } as any)
    expect(feed("ana")).toHaveLength(1)
  })

  it.each([[undefined], ["off"], ["true"]])(
    "reads and writes nothing while BILL_CHANGE_ALERTS is %s",
    async value => {
      if (value === undefined) delete process.env.BILL_CHANGE_ALERTS
      else process.env.BILL_CHANGE_ALERTS = value
      const { db } = require("../firebase")
      const reads = [
        jest.spyOn(db, "collectionGroup"),
        jest.spyOn(db, "getAll"),
        jest.spyOn(db, "doc")
      ]
      const before = new Map(mockStore)

      await alertTestifiersOfBillChanges.run({
        data: {
          before: { exists: true, data: () => bill([referred, heard]) },
          after: { exists: true, data: () => bill([referred, heard, draft]) }
        },
        params: { court: "194", billId: "H1" }
      } as any)
      await scrape([draft])

      expect(mockStore).toEqual(before)
      for (const read of reads) expect(read).not.toHaveBeenCalled()
    }
  )
})
