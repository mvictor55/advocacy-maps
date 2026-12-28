import { OTHER_PART, sortedBills, subIssueOf } from "../shared"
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

const heardAt = (hearingId: number, ...titles: string[]) =>
  mockStore.set(`events/hearing-${hearingId}`, {
    content: {
      HearingAgendas: [
        {
          DocumentsInAgenda: titles.map((Title, i) => ({
            BillNumber: `H${100 + i}`,
            Title
          }))
        }
      ]
    }
  })

const file = (id: string, title: string, committee: string | null) =>
  mockStore.set(`generalCourts/195/bills/${id}`, {
    id,
    content: { Title: title },
    ...(committee ? { currentCommittee: { id: committee } } : {})
  })

// Home insurance, under insurance (J11), was drawn from hearing 5372.
const OURS = `${subs("u1")}/sub-issue-195-5372`

describe("updateFollowers", () => {
  // The job is behind the server-side switch (environment.ts).
  const original = process.env.ISSUE_UPDATES
  beforeEach(() => {
    process.env.ISSUE_UPDATES = "on"
    mockStore.clear()
    jest.spyOn(console, "log").mockImplementation(() => undefined)
    heardAt(5372, "An Act to insure old roofs")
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
      followHearing("u1", 5372)
      file("H1", "An Act insuring old roofs", "J11")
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

  it("leaves followers of hearings alone in a session that goes by them", async () => {
    followHearing("u1", 5372)
    const before = new Map(mockStore)
    await updateFollowers(194)
    expect(mockStore).toEqual(before)
  })

  it("carries a hearing's follower into the new session, once", async () => {
    followHearing("u1", 5372)
    await updateFollowers(195)
    expect(mockStore.get(OURS)).toMatchObject({
      type: "subIssue",
      billIds: [],
      subIssueLookup: { court: 195, issueId: "insurance", subIssueId: 5372 }
    })
    expect(feed("u1")).toMatchObject([
      { change: "carried", header: subIssueOf(5372)!.name, billCount: 0 }
    ])

    // They unfollow it; the hearing's record stays, and does not bring it back.
    mockStore.delete(OURS)
    await updateFollowers(195)
    expect(mockStore.has(OURS)).toBe(false)
    expect(feed("u1")).toHaveLength(1)
  })

  it("carries two hearings on one subject to one sub-issue", async () => {
    followHearing("u1", 5187)
    followHearing("u1", 5436)
    await updateFollowers(195)
    expect(
      [...mockStore.keys()].filter(k => k.includes("/sub-issue-195-"))
    ).toEqual([`${subs("u1")}/sub-issue-195-5187`])
    expect(feed("u1")).toHaveLength(1)
  })

  it("adds a bill filed again once its committee has it", async () => {
    followHearing("u1", 5372)
    await updateFollowers(195)

    file("H1", "An Act insuring old roofs", null)
    await updateFollowers(195)
    expect(mockStore.has(`${subs("u1")}/bill-195-H1`)).toBe(false)

    file("H1", "An Act insuring old roofs", "J11")
    file("H2", "An Act relative to something new", "J11")
    file("H3", "An Act insuring old roofs", "J28")
    await updateFollowers(195)
    expect(mockStore.get(`${subs("u1")}/bill-195-H1`)).toEqual({
      topicName: "bill-195-H1",
      uid: "u1",
      billLookup: { billId: "H1", court: 195 },
      type: "bill"
    })
    expect(mockStore.has(`${subs("u1")}/bill-195-H2`)).toBe(false)
    expect(mockStore.has(`${subs("u1")}/bill-195-H3`)).toBe(false)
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

  describe("for an issue whose bills are sorted one by one", () => {
    const RENT = 5474
    const follow = (court: number, subIssueId: number, name: string) =>
      mockStore.set(`${subs("u1")}/sub-issue-${court}-${subIssueId}`, {
        type: "subIssue",
        topicName: `sub-issue-${court}-${subIssueId}`,
        uid: "u1",
        billIds: [],
        added: [],
        subIssueLookup: { court, issueId: "housing", subIssueId, name }
      })
    const filed = (court: number, id: string, title: string) =>
      mockStore.set(`generalCourts/${court}/bills/${id}`, {
        id,
        content: { Title: title }
      })
    const followed = (court: number) =>
      [...mockStore.keys()]
        .filter(k => k.startsWith(`${subs("u1")}/bill-${court}-`))
        .map(k => k.split("-").at(-1))

    it("follows a part's sorted bills this session, and no others", async () => {
      const bills = await sortedBills(194, "housing")
      const rent = bills.find(b => b.part === RENT)!
      const other = bills.find(b => b.part === OTHER_PART)!
      filed(194, rent.id, rent.title)
      filed(194, other.id, other.title)
      follow(194, RENT, "Rent, landlords and tenants")
      await updateFollowers(194)
      expect(followed(194)).toEqual([rent.id])
    })

    it("never follows the bills that fit no part, even for a made-up record", async () => {
      const other = (await sortedBills(194, "housing")).find(
        b => b.part === OTHER_PART
      )!
      filed(194, other.id, other.title)
      follow(194, OTHER_PART, "Other housing bills")
      await updateFollowers(194)
      expect(followed(194)).toEqual([])
      expect(mockStore.has(`${subs("u1")}/sub-issue-194-${OTHER_PART}`)).toBe(
        false
      )
    })

    it("carries a follower of a part into the new session", async () => {
      follow(194, RENT, "Rent, landlords and tenants")
      await updateFollowers(195)
      expect(
        mockStore.get(`${subs("u1")}/sub-issue-195-${RENT}`)
      ).toMatchObject({ subIssueLookup: { court: 195, issueId: "housing" } })
    })

    it("does not carry a follower of a hearing to the part of its number", async () => {
      followHearing("u1", RENT)
      await updateFollowers(195)
      expect(mockStore.has(`${subs("u1")}/sub-issue-195-${RENT}`)).toBe(false)
    })
  })
})
