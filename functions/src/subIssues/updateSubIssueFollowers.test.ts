import { OTHER_PART, subIssueOf } from "../shared"
import { readLists } from "../shared/sortedBills/lists"
import { feed, store, subs } from "./firestore.fixture"
import { updateFollowers } from "./updateSubIssueFollowers"

jest.mock("../firebase", () => require("./firestore.fixture").firebase)

const file = (id: string, title: string, committee: string | null) =>
  store.set(`generalCourts/195/bills/${id}`, {
    id,
    content: { Title: title },
    ...(committee ? { currentCommittee: { id: committee } } : {})
  })

/** The bills of a sub-issue of Housing's last session, and a title of its
 * own. */
const RENT = 5474
const under = (part: number) =>
  readLists(194).filter(
    ({ place }) => place?.issue === "housing" && place.part === part
  )
const [rent] = under(RENT)

const follow = (court: number, subIssueId: number, issueId = "housing") =>
  store.set(`${subs("u1")}/sub-issue-${court}-${subIssueId}`, {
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
    store.clear()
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
      const before = new Map(store)

      await updateFollowers(195)

      expect(store).toEqual(before)
      for (const read of reads) expect(read).not.toHaveBeenCalled()
    }
  )

  it("carries a follower into the new session, once", async () => {
    follow(194, RENT)
    await updateFollowers(195)
    expect(store.get(OURS)).toMatchObject({
      type: "subIssue",
      billIds: [],
      subIssueLookup: { court: 195, issueId: "housing", subIssueId: RENT }
    })
    expect(feed("u1")).toMatchObject([
      { change: "carried", header: subIssueOf(RENT)!.name, billCount: 0 }
    ])

    // They unfollow it; last session's record stays, and does not bring it
    // back.
    store.delete(OURS)
    await updateFollowers(195)
    expect(store.has(OURS)).toBe(false)
    expect(feed("u1")).toHaveLength(1)
  })

  it("adds a bill filed again, whichever committee has it", async () => {
    follow(194, RENT)
    await updateFollowers(195)

    file("H1", rent.title, "J11")
    file("H2", "An Act relative to something new", "J28")
    await updateFollowers(195)
    expect(store.get(`${subs("u1")}/bill-195-H1`)).toEqual({
      topicName: "bill-195-H1",
      uid: "u1",
      billLookup: { billId: "H1", court: 195 },
      type: "bill"
    })
    expect(store.has(`${subs("u1")}/bill-195-H2`)).toBe(false)
    expect(feed("u1").at(-1)).toMatchObject({ change: "added", billCount: 1 })

    // The next day there is nothing new to say.
    await updateFollowers(195)
    expect(feed("u1")).toHaveLength(2)
  })

  it("tells the followers of one no longer on the list, and lets it go", async () => {
    const closed = `${subs("u1")}/sub-issue-195-1`
    store.set(closed, {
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
    expect(store.has(closed)).toBe(false)
    expect(feed("u1")).toMatchObject([
      { change: "closed", header: "Lighthouses", billCount: 0 }
    ])
  })

  describe("in a session whose bills are sorted one by one", () => {
    const followed = () =>
      [...store.keys()]
        .filter(k => k.startsWith(`${subs("u1")}/bill-194-`))
        .map(k => k.split("-").at(-1))
    const filed = ({ id, title }: { id: string; title: string }) =>
      store.set(`generalCourts/194/bills/${id}`, {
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
      // Taxes, and is sorted into one sub-issue of one of them.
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

    /** The bill as the Legislature's record has it on a day. */
    const recorded = (
      id: string,
      title: string,
      Action: string,
      Date: string
    ) =>
      store.set(`generalCourts/194/bills/${id}`, {
        id,
        content: { Title: title },
        history: [{ Action, Branch: "Senate", Date }]
      })
    const draft = "An Act about rents, in other words"
    const NOW = Date.parse("2026-03-10")

    it("says what happened to a bill replaced since, once for two sub-issues", async () => {
      recorded(rent.id, rent.title, "Read", "2026-01-05")
      follow(194, RENT)
      await updateFollowers(194, NOW)
      expect(feed("u1")).toHaveLength(1)

      recorded(
        rent.id,
        rent.title,
        "Accompanied a new draft, see S9999",
        "2026-03-09"
      )
      recorded("S9999", draft, `New draft of ${rent.id}`, "2026-03-09")
      await updateFollowers(194, NOW)
      expect(followed().sort()).toEqual([rent.id, "S9999"].sort())
      expect(feed("u1").slice(1)).toMatchObject([
        {
          type: "movedOn",
          group: "subIssue",
          header: "Rent, landlords and tenants",
          path: `/issues/194/housing/${RENT}#follow`,
          moves: [{ from: [rent.id], to: "S9999", title: draft }]
        }
      ])
      await updateFollowers(194, NOW)
      expect(feed("u1")).toHaveLength(2)
    })

    it("calls a bill added where the move is long past", async () => {
      recorded(rent.id, rent.title, "Read", "2025-01-05")
      follow(194, RENT)
      await updateFollowers(194, NOW)
      recorded(
        rent.id,
        rent.title,
        "Accompanied a new draft, see S9999",
        "2025-06-09"
      )
      recorded("S9999", draft, `New draft of ${rent.id}`, "2025-06-09")
      await updateFollowers(194, NOW)
      expect(feed("u1").slice(1)).toMatchObject([
        { type: "subIssue", change: "added", bills: [{ id: "S9999" }] }
      ])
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
        store.get(`${subs("u1")}/sub-issue-194-${id}`).subIssueLookup
      expect(lookup(5402)).toMatchObject({ issueId: "health-costs" })
      expect(lookup(5383)).toMatchObject({ issueId: "public-safety" })
      expect(feed("u1").map(n => n.change)).toEqual(["added", "added"])
    })

    it("never follows bills that have only their kind in common, even for a made-up record", async () => {
      // The bills that fit no sub-issue of housing, and those about one named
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
        [...store.keys()].filter(k => k.includes("/sub-issue-194-"))
      ).toEqual([])
    })
  })
})
