import { feed, followBill, made, store, subs } from "./firestore.fixture"
import { updateBillFollowers } from "./updateBillFollowers"
import { updateProposalFollowers } from "./updateProposalFollowers"

jest.mock("../firebase", () => require("./firestore.fixture").firebase)

const NOW = Date.parse("2026-03-10T13:00:00Z")
const roofs = "An Act to insure old roofs"

/** A bill as MAPLE has it, with one line of its record. */
const file = (id: string, title: string, Action: string, Date = "2026-03-09") =>
  store.set(`generalCourts/194/bills/${id}`, {
    id,
    content: { Title: title },
    history: [{ Action, Branch: "House", Date: `${Date}T00:00:00` }]
  })
const bill = (id: string) => `${subs("u1")}/bill-194-${id}`

describe("updateBillFollowers", () => {
  // The job is behind the server-side switch (environment.ts).
  const original = process.env.ISSUE_UPDATES
  beforeEach(() => {
    process.env.ISSUE_UPDATES = "on"
    store.clear()
    made.clear()
    jest.spyOn(console, "log").mockImplementation(() => undefined)
    file("H1", roofs, "Accompanied a new draft, see H40")
    file("H40", "An Act to insure roofs of any age", "New draft of H1")
    followBill("u1", 194, "H1")
  })
  afterEach(() => {
    if (original === undefined) delete process.env.ISSUE_UPDATES
    else process.env.ISSUE_UPDATES = original
    jest.restoreAllMocks()
  })

  it("reads and writes nothing while ISSUE_UPDATES is off", async () => {
    process.env.ISSUE_UPDATES = "off"
    const { db } = require("../firebase")
    const read = jest.spyOn(db, "collectionGroup")
    const before = new Map(store)
    await updateBillFollowers(194, NOW)
    expect(store).toEqual(before)
    expect(read).not.toHaveBeenCalled()
  })

  it("moves a follower along with a replaced bill, and tells them once", async () => {
    await updateBillFollowers(194, NOW)
    expect(store.get(bill("H40"))).toMatchObject({
      type: "bill",
      billLookup: { billId: "H40", court: 194 }
    })
    expect(feed("u1")).toEqual([
      {
        type: "movedOn",
        group: "bill",
        header: roofs,
        bodyText: "",
        court: "194",
        path: "/bills/194/H40#follow",
        moves: [
          {
            from: ["H1"],
            to: "H40",
            title: "An Act to insure roofs of any age",
            how: "replaced",
            drafted: true,
            action: "Accompanied a new draft, see H40"
          }
        ],
        moveCount: 1,
        timestamp: "now",
        delivered: false
      }
    ])
    await updateBillFollowers(194, NOW)
    expect(feed("u1")).toHaveLength(1)
  })

  it("leaves one they then unfollow that way, wherever it goes", async () => {
    await updateBillFollowers(194, NOW)
    store.delete(bill("H40"))
    file("H40", "An Act to insure roofs of any age", "Accompanied S50")
    file("S50", "An Act on all roofs", "Accompanied by H40")
    await updateBillFollowers(194, NOW)
    expect(store.has(bill("H40"))).toBe(false)
    expect(store.has(bill("S50"))).toBe(false)
    expect(feed("u1")).toHaveLength(1)
  })

  it("goes on with the bill it became, and says that move once", async () => {
    await updateBillFollowers(194, NOW)
    file("H40", "An Act to insure roofs of any age", "Accompanied S50")
    file("S50", "An Act on all roofs", "Accompanied by H40")
    await updateBillFollowers(194, NOW)
    await updateBillFollowers(194, NOW)
    expect(store.has(bill("S50"))).toBe(true)
    expect(feed("u1").slice(1)).toMatchObject([
      { moves: [{ from: ["H40"], to: "S50", how: "attached" }] }
    ])
  })

  it("does not give them the bill's match in the other chamber", async () => {
    // H80 and S33 are one proposal, by their text.
    file("H80", "An Act on eels", "Accompanied a new draft, see H90")
    file("S33", "An Act on eels", "Accompanied a new draft, see S91")
    file("H90", "An Act on eels and herring", "New draft of H80")
    file("S91", "An Act on river fish", "New draft of S33")
    store.delete(bill("H1"))
    followBill("u1", 194, "H80")
    await updateBillFollowers(194, NOW)
    const followed = [...store.keys()].filter(k => k.startsWith(subs("u1")))
    expect(followed).toEqual([bill("H80"), bill("H90")])
  })

  it.each([
    ["was long ago", "2026-01-09", "2025-02-01"],
    ["came before they followed the bill", "2026-02-20", "2026-03-05"]
  ])("does nothing about a move that %s", async (_, moved, followed) => {
    file("H1", roofs, "Accompanied a new draft, see H40", moved)
    made.set(bill("H1"), followed)
    await updateBillFollowers(194, NOW)
    expect(store.has(bill("H40"))).toBe(false)
    expect(feed("u1")).toEqual([])
  })

  it("leaves a bill followed through its proposal to that", async () => {
    store.set(`${subs("u1")}/thread-194-H1`, {
      type: "thread",
      topicName: "thread-194-H1",
      uid: "u1",
      billIds: ["H1"],
      added: [],
      threadLookup: { court: 194, billId: "H1", title: roofs }
    })
    await updateProposalFollowers(194)
    await updateBillFollowers(194, NOW)
    expect(feed("u1")).toMatchObject([{ group: "thread" }])
  })
})
