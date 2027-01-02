import { updateProposalFollowers } from "./updateProposalFollowers"
import { readLists } from "../shared/sortedBills/lists"
import { feed, followBill, store, subs } from "./firestore.fixture"
import { updateFollowers } from "./updateSubIssueFollowers"

jest.mock("../firebase", () => require("./firestore.fixture").firebase)
// Two proposals read from omnibus proposals: no bill is just about the first,
// and a bill turned up for the second.
jest.mock("../shared/omnibus", () => ({
  ...jest.requireActual("../shared/omnibus"),
  omnibusOf: () => ({
    inside: [
      { key: "roof-grants", own: [] },
      { key: "old-roofs", own: ["H1"] }
    ]
  })
}))

/** A bill as MAPLE has it, with the actions the Legislature recorded. */
const file = (
  court: number,
  id: string,
  title: string,
  actions: string[] = [],
  committee?: string
) =>
  store.set(`generalCourts/${court}/bills/${id}`, {
    id,
    content: { Title: title },
    history: actions.map(Action => ({ Action, Branch: "House", Date: null })),
    ...(committee ? { currentCommittee: { id: committee } } : {})
  })

/** A proposal followed when it was H1 and its companion S1. */
const followProposal = (uid: string, court = 194, billIds = ["H1", "S1"]) => {
  billIds.forEach(id => followBill(uid, court, id))
  store.set(`${subs(uid)}/thread-${court}-7000-H1`, {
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

const PROPOSAL = `${subs("u1")}/thread-194-7000-H1`
const roofs = "An Act to insure old roofs"

describe("updateProposalFollowers", () => {
  // The job is behind the server-side switch (environment.ts).
  const original = process.env.ISSUE_UPDATES
  beforeEach(() => {
    process.env.ISSUE_UPDATES = "on"
    store.clear()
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
      const { db } = require("../firebase")
      const reads = [
        jest.spyOn(db, "collectionGroup"),
        jest.spyOn(db, "collection"),
        jest.spyOn(db, "getAll")
      ]
      const before = new Map(store)

      await updateProposalFollowers(194)

      expect(store).toEqual(before)
      for (const read of reads) expect(read).not.toHaveBeenCalled()
    }
  )

  it("follows the number a proposal moved to, and tells its follower once", async () => {
    followProposal("u1")
    await updateProposalFollowers(194)

    expect(store.get(`${subs("u1")}/bill-194-H40`)).toEqual({
      topicName: "bill-194-H40",
      uid: "u1",
      billLookup: { billId: "H40", court: 194 },
      type: "bill"
    })
    expect(store.get(PROPOSAL)).toMatchObject({
      billIds: ["H1", "S1", "H40"],
      added: ["H1", "S1", "H40"],
      threadLookup: { title: roofs }
    })
    expect(feed("u1")).toEqual([
      {
        type: "movedOn",
        group: "thread",
        header: roofs,
        bodyText: "",
        court: "194",
        // Its page, at the button that unfollows it.
        path: "/issues/194/proposals/H1#follow",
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

    expect(store.get(PROPOSAL).billIds).toEqual([
      "H1",
      "S1",
      "H40",
      "S50",
      "S51"
    ])
    expect(feed("u1")).toMatchObject([
      { moves: [{ to: "H40" }, { to: "S50" }, { to: "S51" }], moveCount: 3 }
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
    expect(store.get(`${subs("u1")}/bill-194-H5350`)).toBeDefined()
    expect(feed("u1")).toMatchObject([
      { type: "movedOn", moves: [{ to: "H40" }, { to: "H5350" }] }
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

    expect(store.get(PROPOSAL).billIds).toEqual(["H1", "S1", "H40"])
    expect(feed("u1")).toMatchObject([
      { moves: [{ from: ["H1"], to: "H40" }], moveCount: 1 }
    ])
  })

  it("does not send a follower on to a study order", async () => {
    file(194, "H1", roofs, [
      "Accompanied a study order, see H90",
      "Accompanied by H90"
    ])
    file(194, "H90", "Study Order", ["Accompanied by H1", "Accompanied by H7"])
    file(194, "H7", "An Act about bridges", [])
    followProposal("u1")
    const before = new Map(store)
    await updateProposalFollowers(194)
    expect(store).toEqual(before)
  })

  it("waits for a number MAPLE has no copy of yet", async () => {
    store.delete("generalCourts/194/bills/H40")
    followProposal("u1")
    const before = new Map(store)
    await updateProposalFollowers(194)
    expect(store).toEqual(before)

    file(194, "H40", "An Act to insure roofs of any age", ["New draft of H1"])
    await updateProposalFollowers(194)
    expect(store.get(PROPOSAL).billIds).toEqual(["H1", "S1", "H40"])
    expect(feed("u1")).toHaveLength(1)
  })

  it("follows both where a House and a Senate bill went into different ones", async () => {
    file(194, "S1", "An Act insuring old roofs", [
      "Accompanied a new draft, see S60"
    ])
    file(194, "S60", "An Act on roofs and gutters", ["New draft of S1"])
    followProposal("u1")
    await updateProposalFollowers(194)

    expect(store.get(PROPOSAL).billIds).toEqual(["H1", "S1", "H40", "S60"])
    expect(feed("u1")).toMatchObject([
      {
        moves: [
          { from: ["H1"], to: "H40" },
          { from: ["S1"], to: "S60" }
        ]
      }
    ])
  })

  it("names both bills where they went into one, and how they did", async () => {
    file(194, "S1", "An Act insuring old roofs", ["Accompanied S43"])
    file(194, "H1", roofs, ["Accompanied S43"])
    file(194, "S43", "An Act about houses", [
      "Accompanied by H1",
      "Accompanied by S1"
    ])
    followProposal("u1")
    await updateProposalFollowers(194)
    expect(feed("u1")).toMatchObject([
      {
        moveCount: 1,
        moves: [
          {
            from: ["H1", "S1"],
            to: "S43",
            title: "An Act about houses",
            how: "attached",
            action: "Accompanied S43"
          }
        ]
      }
    ])
  })

  it("tells of each of two proposals that went into one bill", async () => {
    file(194, "H2", "An Act about ponds", ["Accompanied a new draft, see H40"])
    followProposal("u1")
    followBill("u1", 194, "H2")
    store.set(`${subs("u1")}/thread-194-H2`, {
      type: "thread",
      topicName: "thread-194-H2",
      uid: "u1",
      billIds: ["H2"],
      added: ["H2"],
      threadLookup: { court: 194, billId: "H2", title: "An Act about ponds" }
    })
    await updateProposalFollowers(194)
    expect(
      feed("u1").map(({ header, moves }) => [header, moves[0].from])
    ).toEqual([
      [roofs, ["H1"]],
      ["An Act about ponds", ["H2"]]
    ])
    // The bill was added by one of them, and stays with the other.
    expect(store.get(`${subs("u1")}/thread-194-H2`)).toMatchObject({
      billIds: ["H2", "H40"],
      added: ["H2"]
    })
  })

  it("tells them of a number they follow already, and leaves it theirs", async () => {
    followProposal("u1")
    followBill("u1", 194, "H40")
    await updateProposalFollowers(194)
    expect(store.get(PROPOSAL)).toMatchObject({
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

  describe("when the proposal's own bills change, from the 195th session on", () => {
    const ID = `${subs("u1")}/thread-195-7000-H1`
    const why = "H.1 is about roofs, and S.1 about walls."
    /** What the daily job has put on a bill (functions/src/proposals). */
    const put = (id: string, kept: object) => {
      const path = `generalCourts/195/bills/${id}`
      store.set(path, { ...store.get(path), ...kept })
    }
    const apartFrom = (bill: string) => ({
      proposal: null,
      apart: [
        { bill, by: "ai", checked: false, who: null, on: "2027-02-01", why }
      ]
    })
    beforeEach(() => {
      file(195, "H1", roofs)
      file(195, "S1", "An Act insuring old walls")
    })

    it("follows a bill that joins, and sends nothing", async () => {
      followProposal("u1", 195, ["H1"])
      for (const id of ["H1", "S1"]) put(id, { proposal: ["H1", "S1"] })
      await updateProposalFollowers(195)
      expect(store.get(`${subs("u1")}/bill-195-S1`)).toBeDefined()
      expect(store.get(ID)).toMatchObject({
        billIds: ["H1", "S1"],
        added: ["H1", "S1"]
      })
      expect(feed("u1")).toEqual([])
    })

    it("leaves who follows the bill alone with that bill", async () => {
      followBill("u2", 195, "H1")
      followProposal("u1", 195, ["H1"])
      for (const id of ["H1", "S1"]) put(id, { proposal: ["H1", "S1"] })
      await updateProposalFollowers(195)
      expect(store.get(`${subs("u2")}/bill-195-S1`)).toBeUndefined()
    })

    it("goes on following both where one is taken out, and says so once", async () => {
      followProposal("u1", 195)
      put("H1", apartFrom("S1"))
      put("S1", apartFrom("H1"))
      await updateProposalFollowers(195)

      const other = `${subs("u1")}/thread-195-S1`
      expect(store.get(ID)).toMatchObject({ billIds: ["H1"], added: ["H1"] })
      expect(store.get(other)).toMatchObject({
        type: "thread",
        billIds: ["S1"],
        added: ["S1"],
        threadLookup: { billId: "S1", title: "An Act insuring old walls" }
      })
      for (const id of ["H1", "S1"])
        expect(store.get(`${subs("u1")}/bill-195-${id}`)).toBeDefined()
      expect(feed("u1")).toEqual([
        {
          type: "takenOut",
          header: roofs,
          path: "/issues/195/proposals/H1",
          bodyText: "",
          court: "195",
          takenOut: [
            {
              bills: ["S1"],
              title: "An Act insuring old walls",
              path: "/issues/195/proposals/S1#follow",
              by: "ai",
              checked: false,
              why
            }
          ],
          timestamp: "now",
          delivered: false
        }
      ])

      const before = new Map(store)
      await updateProposalFollowers(195)
      expect(store).toEqual(before)

      // Each goes its own way from then on.
      file(195, "S7", "An Act about walls", [])
      for (const id of ["S1", "S7"])
        put(id, { proposal: ["S1", "S7"], apart: null })
      await updateProposalFollowers(195)
      expect(store.get(other).billIds).toEqual(["S1", "S7"])
      expect(store.get(ID).billIds).toEqual(["H1"])
      expect(feed("u1")).toHaveLength(1)
    })
  })

  describe("one with no bill of its own", () => {
    const followInside = (billId: string) =>
      store.set(`${subs("u1")}/thread-194-${billId}`, {
        type: "thread",
        topicName: `thread-194-${billId}`,
        uid: "u1",
        billIds: [],
        added: [],
        threadLookup: { court: 194, billId, title: "Grants for roofs" }
      })

    it("is left as it is, and never taken for a bill", async () => {
      followInside("roof-grants")
      const before = new Map(store)
      await updateProposalFollowers(194)
      expect(store).toEqual(before)
    })

    it("follows a bill that turns up for it", async () => {
      followInside("old-roofs")
      await updateProposalFollowers(194)
      const { billIds, threadLookup } = store.get(
        `${subs("u1")}/thread-194-old-roofs`
      )
      expect(billIds).toEqual(expect.arrayContaining(["H1", "H40"]))
      expect(threadLookup.billId).toBe("old-roofs")
      expect(store.has(`${subs("u1")}/bill-194-H1`)).toBe(true)
    })
  })

  it("leaves another session's records alone", async () => {
    followProposal("u1", 193)
    const before = new Map(store)
    await updateProposalFollowers(194)
    expect(store).toEqual(before)
  })

  describe("beside a followed sub-issue", () => {
    // Home insurance, and the title of a bill sorted there last session.
    const SUB_ISSUE = `${subs("u1")}/sub-issue-195-5372`
    const { title } = readLists(194).find(b => b.place?.part === 5372)!
    beforeEach(() => {
      store.set(SUB_ISSUE, {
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

    it("says a move once, of the proposal", async () => {
      // The new draft is filed under last session's title.
      file(195, "H40", title, ["New draft of H1"])
      await updateProposalFollowers(195)
      await updateFollowers(195)

      expect(store.get(SUB_ISSUE).billIds).toEqual(["H40"])
      expect(store.get(`${subs("u1")}/thread-195-7000-H1`)).toMatchObject({
        billIds: ["H1", "H40"],
        added: ["H1", "H40"]
      })
      expect(feed("u1")).toMatchObject([{ type: "movedOn", group: "thread" }])
    })

    it("says no more when the sub-issue is given it on a later morning", async () => {
      file(195, "H40", "An Act insuring old roofs", ["New draft of H1"])
      await updateProposalFollowers(195)
      await updateFollowers(195)
      expect(feed("u1")).toMatchObject([{ type: "movedOn" }])

      // Its title is put right, and is one MAPLE knows.
      file(195, "H40", title, ["New draft of H1"])
      await updateProposalFollowers(195)
      await updateFollowers(195)
      expect(store.get(SUB_ISSUE).billIds).toEqual(["H40"])
      expect(feed("u1")).toHaveLength(1)
    })
  })
})
