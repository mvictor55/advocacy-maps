import { OTHER_PART, subIssueOf } from "../shared"
import { readLists } from "../shared/sortedBills/lists"
import { updateFollowers } from "./updateSubIssueFollowers"

/** A small stand-in for Firestore: documents by path, and the few ways the
 * job reads and writes them. */
const mockStore = new Map<string, any>()
jest.mock("../firebase", () => {
  const pick = (data: any, path: string) =>
    path.split(".").reduce((at, key) => at?.[key], data)
  const ref = (path: string) => ({ path, id: path.split("/").pop() })
  const snap = (path: string) => ({
    id: path.split("/").pop(),
    exists: mockStore.has(path),
    ref: ref(path),
    data: () => mockStore.get(path),
    get: (field: string) => pick(mockStore.get(path), field)
  })
  const query = (paths: () => string[]) => {
    const q: any = {
      where: (field: string, op: string, value: any) =>
        query(() =>
          paths().filter(path => {
            const own = pick(mockStore.get(path), field)
            if (op === "in") return value.includes(own)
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
      // Last may come the fields to read, which have no path.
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
            writes.push(() =>
              mockStore.set(r.path, { ...mockStore.get(r.path), ...data })
            ),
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

const followHearing = (uid: string, hearingId: number) =>
  mockStore.set(`${subs(uid)}/hearing-194-${hearingId}`, {
    type: "hearing",
    topicName: `hearing-194-${hearingId}`,
    uid,
    billIds: ["H100"],
    added: ["H100"],
    hearingLookup: {
      court: 194,
      issueId: "housing",
      hearingId,
      name: "Home Insurance",
      startsAt: 0
    }
  })

const file = (id: string, title: string, committee: string | null) =>
  mockStore.set(`generalCourts/195/bills/${id}`, {
    id,
    content: { Title: title },
    ...(committee ? { currentCommittee: { id: committee } } : {})
  })

/** The bills of a part of Housing's last session, and a title of its own. */
const RENT = 5474
const under = (part: number) =>
  readLists(194).filter(
    ({ place }) => place?.issue === "housing" && place.part === part
  )
const [rent] = under(RENT)

const follow = (court: number, subIssueId: number, issueId = "housing") =>
  mockStore.set(`${subs("u1")}/sub-issue-${court}-${subIssueId}`, {
    type: "subIssue",
    topicName: `sub-issue-${court}-${subIssueId}`,
    uid: "u1",
    billIds: [],
    added: [],
    subIssueLookup: { court, issueId, subIssueId, name: "Its name then" }
  })
const OURS = `${subs("u1")}/sub-issue-195-${RENT}`

describe("updateFollowers", () => {
  // The job is behind the server-side switch (environment.ts).
  const original = process.env.ISSUE_UPDATES
  beforeEach(() => {
    process.env.ISSUE_UPDATES = "on"
    mockStore.clear()
    jest.spyOn(console, "log").mockImplementation(() => undefined)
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
      follow(194, RENT)
      file("H1", rent.title, "J28")
      const { db } = require("../firebase")
      const reads = [
        jest.spyOn(db, "collectionGroup"),
        jest.spyOn(db, "collection"),
        jest.spyOn(db, "getAll")
      ]
      const before = new Map(mockStore)

      await updateFollowers(195)

      expect(mockStore).toEqual(before)
      for (const read of reads) expect(read).not.toHaveBeenCalled()
    }
  )

  it("leaves followers of hearings alone", async () => {
    followHearing("u1", RENT)
    const before = new Map(mockStore)
    for (const court of [193, 194, 195]) await updateFollowers(court)
    expect(mockStore).toEqual(before)
  })

  it("carries a follower into the new session, once", async () => {
    follow(194, RENT)
    await updateFollowers(195)
    expect(mockStore.get(OURS)).toMatchObject({
      type: "subIssue",
      billIds: [],
      subIssueLookup: { court: 195, issueId: "housing", subIssueId: RENT }
    })
    expect(feed("u1")).toMatchObject([
      { change: "carried", header: subIssueOf(RENT)!.name, billCount: 0 }
    ])

    // They unfollow it; last session's record stays, and does not bring it
    // back.
    mockStore.delete(OURS)
    await updateFollowers(195)
    expect(mockStore.has(OURS)).toBe(false)
    expect(feed("u1")).toHaveLength(1)
  })

  it("adds a bill filed again, whichever committee has it", async () => {
    follow(194, RENT)
    await updateFollowers(195)

    file("H1", rent.title, "J11")
    file("H2", "An Act relative to something new", "J28")
    await updateFollowers(195)
    expect(mockStore.get(`${subs("u1")}/bill-195-H1`)).toEqual({
      topicName: "bill-195-H1",
      uid: "u1",
      billLookup: { billId: "H1", court: 195 },
      type: "bill"
    })
    expect(mockStore.has(`${subs("u1")}/bill-195-H2`)).toBe(false)
    expect(feed("u1").at(-1)).toMatchObject({ change: "added", billCount: 1 })

    // The next day there is nothing new to say.
    await updateFollowers(195)
    expect(feed("u1")).toHaveLength(2)
  })

  it("tells the followers of one no longer on the list, and lets it go", async () => {
    const closed = `${subs("u1")}/sub-issue-195-1`
    mockStore.set(closed, {
      type: "subIssue",
      topicName: "sub-issue-195-1",
      uid: "u1",
      billIds: [],
      added: [],
      subIssueLookup: {
        court: 195,
        issueId: "housing",
        subIssueId: 1,
        name: "Lighthouses"
      }
    })
    await updateFollowers(195)
    expect(mockStore.has(closed)).toBe(false)
    expect(feed("u1")).toMatchObject([
      { change: "closed", header: "Lighthouses", billCount: 0 }
    ])
  })

  describe("in a session whose bills are sorted one by one", () => {
    const followed = () =>
      [...mockStore.keys()]
        .filter(k => k.startsWith(`${subs("u1")}/bill-194-`))
        .map(k => k.split("-").at(-1))
    const filed = ({ id, title }: { id: string; title: string }) =>
      mockStore.set(`generalCourts/194/bills/${id}`, {
        id,
        content: { Title: title }
      })

    it("follows a part's bills, and no others", async () => {
      filed(rent)
      filed(under(5367)[0])
      follow(194, RENT)
      await updateFollowers(194)
      expect(followed()).toEqual([rent.id])
    })

    it("tells one who follows parts of both its issues of it once", async () => {
      // A housing proposal the Revenue committee heard is in Housing and in
      // Taxes, and is sorted into one part of one of them.
      filed(rent)
      follow(194, RENT)
      follow(194, 5234, "taxes")
      await updateFollowers(194)
      expect(followed()).toEqual([rent.id])
      expect(feed("u1")).toMatchObject([
        { change: "added", subIssueId: RENT, bills: [{ id: rent.id }] }
      ])
      // From then on each of its updates goes to the one record of the bill.
      await updateFollowers(194)
      expect(followed()).toEqual([rent.id])
      expect(feed("u1")).toHaveLength(1)
    })

    it("keeps the followers of a part that was moved, with its bills", async () => {
      // Followed as one of Insurance and banking's, and of an issue closed.
      const [moved, joined] = [5402, 5383].map(
        part => readLists(194).find(({ place }) => place?.part === part)!
      )
      filed(moved)
      filed(joined)
      follow(194, 5402, "insurance")
      follow(194, 5383, "emergencies")
      await updateFollowers(194)
      expect(followed().sort()).toEqual([joined.id, moved.id].sort())
      const lookup = (id: number) =>
        mockStore.get(`${subs("u1")}/sub-issue-194-${id}`).subIssueLookup
      expect(lookup(5402)).toMatchObject({ issueId: "health-costs" })
      expect(lookup(5383)).toMatchObject({ issueId: "public-safety" })
      expect(feed("u1").map(n => n.change)).toEqual(["added", "added"])
    })

    it("never follows bills that have only their kind in common, even for a made-up record", async () => {
      // The bills that fit no part of housing, and those about one named
      // public employee.
      const other = under(OTHER_PART)[0]
      const named = readLists(194).find(b => b.place?.part === 5163)!
      filed(other)
      filed(named)
      follow(194, OTHER_PART)
      follow(194, 5163, "public-employees")
      await updateFollowers(194)
      expect(followed()).toEqual([])
      expect(
        [...mockStore.keys()].filter(k => k.includes("/sub-issue-194-"))
      ).toEqual([])
    })
  })
})
