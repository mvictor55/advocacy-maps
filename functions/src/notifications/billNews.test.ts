import { populateBillHistoryNotificationEvents } from "./populateBillHistoryNotificationEvents"
import { publishNotifications } from "./publishNotifications"

/** A small stand-in for Firestore: documents by path, and the few ways these
 * functions read and write them. */
const mockStore = new Map<string, any>()
jest.mock("../firebase", () => {
  const ref = (path: string) => ({
    path,
    get: async () => snap(path),
    update: async (data: any) =>
      mockStore.set(path, { ...mockStore.get(path), ...data })
  })
  const snap = (path: string) => ({
    id: path.split("/").pop(),
    exists: mockStore.has(path),
    data: () => mockStore.get(path),
    get: (field: string) =>
      field.split(".").reduce((at, name) => at?.[name], mockStore.get(path))
  })
  const query = (paths: () => string[]) => {
    const q: any = {
      where: (field: string, op: string, value: any) =>
        query(() =>
          paths().filter(path => {
            const held = field
              .split(".")
              .reduce((at, name) => at?.[name], mockStore.get(path))
            return op === "in" ? value.includes(held) : held === value
          })
        ),
      select: () => q,
      limit: () => q,
      get: async () => {
        const docs = paths().map(snap)
        return Object.assign(docs, { docs, empty: docs.length === 0 })
      }
    }
    return q
  }
  const parentOf = (path: string) => path.split("/").slice(0, -1).join("/")
  const db = {
    doc: ref,
    collection: (name: string) => {
      const base = name.replace(/^\//, "")
      const child = (id = `n${mockStore.size}`) => ref(`${base}/${id}`)
      return {
        ...query(() => [...mockStore.keys()].filter(k => parentOf(k) === base)),
        doc: child,
        add: async (data: any) => mockStore.set(child().path, data)
      }
    },
    collectionGroup: (name: string) =>
      query(() =>
        [...mockStore.keys()].filter(k => k.split("/").at(-2) === name)
      ),
    // The last argument can be which fields to read.
    getAll: jest.fn(async (...refs: { path?: string }[]) =>
      refs.flatMap(r => (r.path ? [snap(r.path)] : []))
    ),
    batch: () => ({
      set: ({ path }: { path: string }, data: any) => mockStore.set(path, data),
      commit: async () => undefined
    })
  }
  const at = (ms: number) => ({ toMillis: () => ms })
  return { db, Timestamp: { now: () => at(Date.now()), fromMillis: at } }
})
jest.mock("firebase-admin/firestore", () => ({
  getFirestore: () => jest.requireMock("../firebase").db
}))
const { db: mockDb } = jest.requireMock("../firebase")
// The session's saved proposals: here, one of two bills.
jest.mock("../shared/proposals/194/together", () => ({
  __esModule: true,
  default: "H1 S1"
}))

const line = (Action: string, Date = "2026-03-09T00:00:00") => ({
  Date,
  Branch: "House",
  Action
})
type Line = ReturnType<typeof line>
const referred = line(
  "Referred to the committee on Financial Services",
  "2025-02-27T00:00:00"
)
const heard = line(
  "Hearing scheduled for 05/12/2025 from 01:00 PM-05:00 PM in A-1",
  "2025-05-01T00:00:00"
)
const draft = line("Accompanied a new draft, see H40")
const read = line("Read second and ordered to a third reading")

const bill = (history: Line[]) => ({
  id: "H1",
  content: { Title: "An Act to insure old roofs" },
  hearingIds: ["hearing-7"],
  history
})

/** The Legislature's record of H1 changes, MAPLE reads it, and its followers
 * are told. */
const scrape = async (after: Line[], before: Line[] | null, court = "194") => {
  const doc = (data: object | null | undefined) => ({
    exists: !!data,
    data: () => data ?? undefined
  })
  mockStore.set(`generalCourts/${court}/bills/H1`, bill(after))
  await populateBillHistoryNotificationEvents.run({
    data: { before: doc(before && bill(before)), after: doc(bill(after)) },
    params: { court, billId: "H1" }
  } as any)
  const event = [...mockStore].find(([path]) =>
    path.startsWith("notificationEvents/")
  )
  if (event)
    await publishNotifications.run({ data: { after: doc(event[1]) } } as any)
}

/** What Ana, who follows H1, has been told. */
const told = () =>
  [...mockStore]
    .filter(([path]) => path.startsWith("users/ana/userNotificationFeed/"))
    .map(([, { uid, notification }]) => ({ uid, ...notification }))
    .sort((a, b) => a.timestamp.toMillis() - b.timestamp.toMillis())

describe("what the followers of a bill are told a committee did", () => {
  const original = process.env.ISSUE_UPDATES
  beforeEach(() => {
    process.env.ISSUE_UPDATES = "on"
    jest.useFakeTimers({
      doNotFake: ["nextTick", "setImmediate"],
      now: new Date("2026-03-10T15:00:00Z")
    })
    jest.spyOn(console, "log").mockImplementation(() => undefined)
    mockStore.clear()
    mockDb.getAll.mockClear()
    mockStore.set("generalCourts/194/bills/H40", {
      content: { Title: "An Act to insure roofs of any age" },
      history: [line("New draft of H1")]
    })
    mockStore.set("users/ana/activeTopicSubscriptions/bill-194-H1", {
      topicName: "bill-194-H1",
      uid: "ana",
      type: "bill"
    })
  })
  afterEach(() => {
    if (original === undefined) delete process.env.ISSUE_UPDATES
    else process.env.ISSUE_UPDATES = original
    jest.restoreAllMocks()
    jest.useRealTimers()
  })

  it("leaves a bill that went into another to the job that moves its followers", async () => {
    // subIssues/updateBillFollowers.ts, which tells them once.
    await scrape([referred, heard, draft], [referred, heard])
    expect(told()).toEqual([])
  })

  it("names the number that carries a bill of an earlier session on", async () => {
    // The job goes by this session's bills alone.
    mockStore.set("generalCourts/193/bills/H40", {
      content: { Title: "An Act to insure roofs of any age" },
      history: [line("New draft of H1")]
    })
    mockStore.set("users/ana/activeTopicSubscriptions/bill-193-H1", {
      topicName: "bill-193-H1",
      uid: "ana",
      type: "bill"
    })
    await scrape([referred, heard, draft], [referred, heard], "193")
    expect(told()).toMatchObject([
      {
        type: "bill",
        billId: "H1",
        court: "193",
        bodyText: "Accompanied a new draft, see H40",
        isBillMatch: true,
        billChange: {
          kind: "newNumber",
          newBillId: "H40",
          newBillTitle: "An Act to insure roofs of any age"
        }
      }
    ])
  })

  const study = line("Accompanied a study order, see H50")

  it("says a bill sent to study is alive as one with the same text", async () => {
    // Titled as the Senate writes it: it is the text that makes them one.
    mockStore.set("generalCourts/194/bills/S1", {
      content: { Title: "An Act insuring old roofs" },
      history: [
        line("Bill reported favorably by committee", "2025-12-18T00:00:00")
      ]
    })
    await scrape([referred, heard, study], [referred, heard])
    expect(told()[0].billChange).toEqual({
      kind: "study",
      newBillId: null,
      newBillTitle: null,
      aliveAs: "S1"
    })
  })

  it("says nothing of one that was set aside too, or of another text", async () => {
    mockStore.set("generalCourts/194/bills/S1", {
      content: { Title: "An Act to insure old roofs" },
      history: [line("Accompanied a study order, see S60")]
    })
    // Under the same title, and not the same bill.
    mockStore.set("generalCourts/194/bills/S2", {
      content: { Title: "An Act to insure old roofs" },
      history: [line("Bill reported favorably by committee")]
    })
    await scrape([referred, heard, study], [referred, heard])
    expect(told()[0].billChange.aliveAs).toBeUndefined()
  })

  it.each([
    [
      "favorable",
      "Bill reported favorably by committee and referred to the committee on House Ways and Means"
    ],
    ["adverse", "Committee recommended ought NOT to pass"],
    ["study", "Accompanied a study order, see H90"]
  ])("says it was a %s report", async (kind, action) => {
    await scrape([referred, line(action)], [referred])
    expect(told()).toMatchObject([
      {
        bodyText: action,
        billChange: { kind, newBillId: null, newBillTitle: null }
      }
    ])
  })

  it("says study where the number it was sent to is a study order", async () => {
    mockStore.set("generalCourts/194/bills/H90", {
      content: { Title: "Study Order" },
      history: [line("Accompanied by H1")]
    })
    await scrape([referred, line("Accompanied H90")], [referred])
    expect(told()[0].billChange).toMatchObject({ kind: "study" })
  })

  it("tells it beside a line that came after it the same day", async () => {
    const adverse = line("Committee recommended ought NOT to pass")
    await scrape([referred, adverse, read], [referred])
    expect(told()).toMatchObject([
      {
        bodyText: adverse.Action,
        billChange: { kind: "adverse" },
        isBillMatch: true
      },
      { bodyText: read.Action, billChange: null, isBillMatch: true }
    ])
  })

  it("still gives a line that came after a new number, without the number", async () => {
    await scrape([referred, draft, read], [referred])
    expect(told()).toMatchObject([{ bodyText: read.Action, billChange: null }])
  })

  it("gives any other line as it did before", async () => {
    await scrape([referred, heard, read], [referred, heard])
    expect(told()).toMatchObject([{ bodyText: read.Action, billChange: null }])
    expect(mockDb.getAll).not.toHaveBeenCalled()
  })

  it.each([
    ["MAPLE first reads a bill", [referred, draft], null],
    ["a history comes back after a day unread", [referred, draft], []],
    [
      "an old line is added",
      [referred, line(draft.Action, "2025-11-03T00:00:00")],
      [referred]
    ]
  ])("does not call it news when %s", async (_, after, before) => {
    await scrape(after as Line[], before as Line[] | null)
    expect(told()).toMatchObject([{ billChange: null }])
  })

  it("still gives the line where the change can't be read", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined)
    mockDb.getAll.mockRejectedValueOnce(new Error("unavailable"))
    await scrape([referred, draft], [referred])
    expect(told()).toMatchObject([{ bodyText: draft.Action, billChange: null }])
  })

  it.each([[undefined], ["off"], ["true"]])(
    "gives the last line alone while ISSUE_UPDATES is %s",
    async value => {
      if (value === undefined) delete process.env.ISSUE_UPDATES
      else process.env.ISSUE_UPDATES = value
      await scrape([referred, draft, read], [referred])
      expect(told()).toMatchObject([
        { bodyText: read.Action, billChange: null }
      ])
      expect(mockDb.getAll).not.toHaveBeenCalled()
    }
  )
})
