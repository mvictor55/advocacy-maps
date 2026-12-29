import type { BiggerBill, Check, MatchPlace } from "../shared/biggerBills"
import { BIGGER_BILLS } from "../shared/biggerBills"
import { tellBiggerBillFollowers } from "./tellBiggerBillFollowers"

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

const feed = (uid: string) =>
  [...mockStore.entries()]
    .filter(([path]) => path.startsWith(`users/${uid}/userNotificationFeed/`))
    .map(([, doc]) => doc.notification)

const file = (id: string, actions: string[], date = "2027-01-04T12:00:00") =>
  mockStore.set(`generalCourts/194/bills/${id}`, {
    id,
    content: { Title: "An Act on the economy" },
    history: actions.map(Action => ({
      Action,
      Branch: "House",
      Date: date
    }))
  })

const follow = (uid: string, billIds: string[], first = billIds[0]) => {
  const topicName = `thread-194-7000-${first}`
  mockStore.set(`users/${uid}/activeTopicSubscriptions/${topicName}`, {
    type: "thread",
    topicName,
    uid,
    billIds,
    added: billIds,
    threadLookup: {
      court: 194,
      issueId: "housing",
      hearingId: 7000,
      billId: first,
      title: "An Act to build homes"
    }
  })
}

const yes: Check = { holds: true, by: "A. Reader", on: "2026-12-30" }
const place = (more: Partial<MatchPlace> = {}): MatchPlace => ({
  kind: "shares",
  bill: "H1",
  section: "1",
  version: "H100",
  bigSection: "7",
  law: null,
  passage: "",
  final: null,
  checked: yes,
  ...more
})
const bigger = (
  places: MatchPlace[],
  more: Partial<BiggerBill> = {}
): BiggerBill[] => [
  {
    court: 194,
    key: "economy",
    name: "economic development bill",
    versions: [
      { branch: "House", bill: "H100" },
      { branch: "Senate", bill: "S200" }
    ],
    final: null,
    compared: null,
    matches: [
      {
        number: 1,
        proposal: "H1",
        summarizes: "H1",
        asBill: "",
        inBigger: {},
        places
      }
    ],
    lookedAt: [],
    issues: {},
    ...more
  }
]
const ended = (result: "same" | "leftOut") =>
  bigger(
    [place({ final: { bill: "H300", section: result === "same" ? "9" : null, result } })], // prettier-ignore
    { final: "H300", compared: "2027-01-05" }
  )

const day = (date: string) => Date.parse(`${date}T08:17:00-05:00`)
const SIGNED = "Signed by the Governor, Chapter 9 of the Acts of 2027"

describe("telling followers of a proposal in a bigger bill", () => {
  const env = { ...process.env }
  beforeEach(() => {
    mockStore.clear()
    jest.spyOn(console, "log").mockImplementation(() => {})
    process.env.ISSUE_UPDATES = "on"
    process.env.BIGGER_BILLS = "on"
    file("H100", ["Passed to be engrossed"])
    file("S200", ["Committee of conference appointed"])
    follow("u1", ["H1", "S1"])
  })
  afterAll(() => {
    process.env = env
  })

  it("says nothing of a match nobody has checked, or one found wrong", async () => {
    const no = { ...yes, holds: false }
    for (const checked of [null, no])
      await tellBiggerBillFollowers(
        bigger([place({ checked })]),
        day("2026-12-31")
      )
    expect(feed("u1")).toEqual([])
  })

  it("sends nothing of one that is only similar, though confirmed", async () => {
    const similar = place({ kind: "similar" })
    await tellBiggerBillFollowers(bigger([similar]), day("2026-12-31"))
    expect(feed("u1")).toEqual([])
    // Beside a section that shares wording, that one alone is told of.
    await tellBiggerBillFollowers(
      bigger([place(), place({ kind: "similar", version: "S200" })]),
      day("2026-12-31")
    )
    expect(feed("u1")).toHaveLength(1)
    expect(feed("u1")[0]).toMatchObject({ bills: [{ id: "H100" }] })
  })

  it("says nothing of what is on file today", async () => {
    follow("u2", ["S1430", "S3161", "H2347"])
    await tellBiggerBillFollowers(BIGGER_BILLS, day("2026-12-31"))
    expect(feed("u2")).toEqual([])
  })

  it("does nothing with either switch off", async () => {
    for (const name of ["ISSUE_UPDATES", "BIGGER_BILLS"]) {
      process.env.ISSUE_UPDATES = process.env.BIGGER_BILLS = "on"
      process.env[name] = "off"
      await tellBiggerBillFollowers(bigger([place()]), day("2026-12-31"))
    }
    expect(feed("u1")).toEqual([])
  })

  it("tells each follower once that a match is confirmed", async () => {
    // Followed twice over, by another of its numbers.
    follow("u1", ["H1"], "S1")
    follow("u2", ["H2"])
    for (const date of ["2026-12-31", "2027-01-01", "2027-01-02"])
      await tellBiggerBillFollowers(bigger([place()]), day(date))
    expect(feed("u1")).toHaveLength(1)
    expect(feed("u1")[0]).toMatchObject({
      type: "biggerBill",
      change: "confirmed",
      result: null,
      header: "An Act to build homes",
      biggerBill: "economic development bill",
      bills: [{ id: "H100" }]
    })
    expect(feed("u1")[0].path).toMatch(/#bigger$/)
    expect(feed("u2")).toEqual([])
  })

  it("does not give it as news to a reader who follows much later", async () => {
    await tellBiggerBillFollowers(bigger([place()]), day("2027-01-04"))
    follow("late", ["H1"])
    file("H100", [SIGNED])
    await tellBiggerBillFollowers(ended("same"), day("2027-03-01"))
    expect(feed("late")).toEqual([])
  })

  it("tells once more when the bill becomes law, once compared", async () => {
    await tellBiggerBillFollowers(bigger([place()]), day("2026-12-31"))
    file("H300", [SIGNED])
    file("H100", ["Reported by H300"])
    // Signed, and its final text not compared yet.
    await tellBiggerBillFollowers(bigger([place()]), day("2027-01-04"))
    expect(feed("u1")).toHaveLength(1)

    for (const date of ["2027-01-05", "2027-01-06"])
      await tellBiggerBillFollowers(ended("leftOut"), day(date))
    expect(feed("u1")).toHaveLength(2)
    expect(feed("u1")[1]).toMatchObject({
      change: "law",
      result: "leftOut",
      bills: [{ id: "H300" }]
    })
  })

  it("says so where the Governor vetoed parts of it", async () => {
    file("H300", [SIGNED.replace("Signed", "Signed (in part)")])
    await tellBiggerBillFollowers(ended("same"), day("2027-01-05"))
    expect(feed("u1")).toMatchObject([{ change: "inPart", result: "same" }])
  })

  it("says when the bill died with its session, on the day", async () => {
    await tellBiggerBillFollowers(bigger([place()]), day("2027-01-05"))
    expect(feed("u1")).toMatchObject([{ change: "confirmed" }])
    for (const date of ["2027-01-06", "2027-01-07"])
      await tellBiggerBillFollowers(bigger([place()]), day(date))
    expect(feed("u1")).toHaveLength(2)
    expect(feed("u1")[1]).toMatchObject({ change: "died", result: null })
  })

  it("tells of the ending alone where it was confirmed after", async () => {
    file("H300", [SIGNED])
    await tellBiggerBillFollowers(ended("same"), day("2027-01-06"))
    expect(feed("u1")).toMatchObject([{ change: "law", result: "same" }])
  })
})
