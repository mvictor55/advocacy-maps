import type {
  Carried,
  Carrier,
  Check,
  InsideProposal,
  Omnibus
} from "../shared/omnibus"
import { feed, store, subs } from "./firestore.fixture"
import { tellCarriedFollowers } from "./tellCarriedFollowers"

jest.mock("../firebase", () => require("./firestore.fixture").firebase)

const file = (
  id: string,
  title: string,
  ...lines: [string, string, string][]
) =>
  store.set(`generalCourts/194/bills/${id}`, {
    id,
    content: { Title: title },
    history: lines.map(([day, Branch, Action]) => ({
      Action,
      Branch,
      Date: `${day}T12:00:00`
    }))
  })

const followProposal = (uid: string, billId: string, billIds: string[]) =>
  store.set(`${subs(uid)}/thread-194-${billId}`, {
    type: "thread",
    topicName: `thread-194-${billId}`,
    uid,
    billIds,
    added: billIds,
    threadLookup: { court: 194, billId, title: "An Act to build homes" }
  })
const followSubIssue = (uid: string, id: number, billIds: string[]) =>
  store.set(`${subs(uid)}/sub-issue-194-${id}`, {
    type: "subIssue",
    topicName: `sub-issue-194-${id}`,
    uid,
    billIds,
    added: billIds,
    subIssueLookup: {
      court: 194,
      issueId: "housing",
      subIssueId: id,
      name: "Zoning"
    }
  })

const match = (more: Partial<Carried> = {}): Carried => ({
  bill: "H1",
  version: "H100",
  sections: Array.from({ length: 10 }, (_, i) => [`${i + 1}`, `${i + 7}`]),
  of: 16,
  differs: "",
  values: [],
  ...more
})
const COMPARED = "2026-12-20"
const session = (more: {
  carrier?: Partial<Carrier>
  carried?: Carried[]
  checks?: Check[]
  inside?: InsideProposal[]
}): Omnibus[] => [
  {
    court: 194,
    carriers: [
      {
        court: 194,
        key: "budget",
        name: "the budget",
        versions: [
          { bill: "H100", branch: "House", compared: COMPARED },
          { bill: "S200", branch: "Senate", compared: COMPARED }
        ],
        final: null,
        readFor: null,
        ...more.carrier
      }
    ],
    carried: more.carried ?? [match()],
    checks: more.checks ?? [],
    inside: more.inside ?? []
  }
]
const FINAL = { final: { bill: "H300", compared: COMPARED } }
const trainingBoards: InsideProposal = {
  key: "zoning-board-training",
  carrier: "budget",
  name: "Training for zoning boards",
  would: "It would train members.",
  texts: { H100: { sections: ["8"], says: "Members must take a course." } },
  subIssues: [5291],
  own: [],
  before: [],
  page: true
}

const at = (date: string) => Date.parse(`${date}T08:17:00-05:00`)
const tell = (on: string, more: Parameters<typeof session>[0] = {}) =>
  tellCarriedFollowers(session(more), at(on))

describe("telling followers of a proposal in a bill that carries it", () => {
  const env = { ...process.env }
  beforeEach(() => {
    store.clear()
    jest.spyOn(console, "log").mockImplementation(() => {})
    process.env.ISSUE_UPDATES = "on"
    process.env.OMNIBUS = "on"
    file("H1", "An Act to build homes", ["2025-02-01", "House", "Referred"])
    file("S1", "An Act to build homes", ["2025-02-01", "Senate", "Referred"])
    file("H100", "An Act making appropriations", [
      "2026-12-22",
      "House",
      "Reported"
    ])
    followProposal("u1", "H1", ["H1"])
  })
  afterAll(() => {
    process.env = env
  })

  it("does nothing unless both switches are on", async () => {
    for (const off of ["ISSUE_UPDATES", "OMNIBUS"]) {
      process.env[off] = "off"
      await tell("2026-12-23")
      process.env[off] = "on"
    }
    expect(feed("u1")).toEqual([])
  })

  it("says a bill that carries part of it was posted, and that nobody checked", async () => {
    await tell("2026-12-23")
    expect(feed("u1")).toEqual([
      expect.objectContaining({
        type: "carried",
        change: "posted",
        header: "An Act to build homes",
        path: "/issues/194/proposals/H1",
        bodyText:
          "The House's version of the budget, H.100, was posted on Dec 22, 2026.",
        billId: "H100",
        itemCount: 1,
        who: "Found by comparing the bills' texts. Not checked by a person yet."
      })
    ])
    expect(feed("u1")[0].items[0]).toMatchObject({
      says: "Part of this is in the budget: 10 of 16 sections.",
      through: null,
      checked: false
    })
  })

  it("tells each thing once, and only the latest of them", async () => {
    await tell("2026-12-23")
    await tell("2026-12-24")
    expect(feed("u1")).toHaveLength(1)
    file(
      "H100",
      "An Act making appropriations",
      ["2026-12-22", "House", "Reported"],
      ["2026-12-28", "House", "Passed to be engrossed"]
    )
    await tell("2026-12-28")
    await tell("2026-12-29")
    expect(feed("u1").map(({ change }) => change)).toEqual(["posted", "passed"])
    expect(feed("u1")[1].bodyText).toBe(
      "The House passed its version of the budget, H.100, on Dec 28, 2026."
    )
    // Someone new hears the latest only.
    followProposal("u2", "H1", ["H1"])
    await tell("2026-12-30")
    expect(feed("u2").map(({ change }) => change)).toEqual(["passed"])
  })

  it("isn't news for long, and not before the texts were compared", async () => {
    await tell("2027-01-20")
    expect(feed("u1")).toEqual([])
    file("H100", "An Act", ["2026-05-01", "House", "Reported"])
    await tell("2026-12-19")
    expect(feed("u1")).toEqual([])
    await tell("2026-12-21")
    expect(feed("u1")).toHaveLength(1)
  })

  it("says what differs", async () => {
    await tell("2026-12-23", {
      carried: [
        match({
          differs: "It leaves out the grants.",
          values: [["July 1, 2030", "July 1, 2027"]]
        })
      ]
    })
    const [{ items, who }] = feed("u1")
    expect(items[0].differs).toBe(
      "It leaves out the grants. Dates and amounts that differ: July 1, 2030, where H.1 says July 1, 2027."
    )
    expect(who).toMatch(/AI says what differs\.$/)
  })

  it("says it became law, and how much of it", async () => {
    file("H300", "An Act making appropriations", [
      "2026-12-27",
      "Executive",
      "Signed by the Governor, Chapter 9 of the Acts of 2026"
    ])
    const sections = Array.from(
      { length: 16 },
      (_, i) => [`${i}`, `${i}`] as const
    )
    await tell("2026-12-28", {
      carrier: FINAL,
      carried: [match(), match({ version: "H300", sections })]
    })
    expect(feed("u1")).toHaveLength(1)
    expect(feed("u1")[0]).toMatchObject({
      change: "law",
      bodyText: "The budget, H.300, became law on Dec 27, 2026.",
      items: [{ says: "This is in the budget: all 16 sections." }]
    })
  })

  it("says the final version leaves it out, and only once", async () => {
    file("H300", "An Act making appropriations", [
      "2026-12-23",
      "House",
      "Reported by committee of conference"
    ])
    await tell("2026-12-24", { carrier: FINAL })
    expect(feed("u1")).toHaveLength(1)
    expect(feed("u1")[0]).toMatchObject({
      change: "agreed",
      items: [
        {
          isOut: true,
          says: "The final version of the budget leaves this out. The House's version, H.100, had part of it."
        }
      ]
    })
    file("H300", "An Act making appropriations", [
      "2026-12-27",
      "Executive",
      "Signed by the Governor, Chapter 9 of the Acts of 2026"
    ])
    await tell("2026-12-28", { carrier: FINAL })
    expect(feed("u1")).toHaveLength(1)
    // Someone who didn't hear it then hears it now.
    followProposal("u2", "H1", ["H1"])
    await tell("2026-12-28", { carrier: FINAL })
    expect(feed("u2")).toMatchObject([{ change: "law", items: [{}] }])
  })

  it("waits for a law's final text to be compared", async () => {
    file("H100", "An Act making appropriations", [
      "2026-12-27",
      "Executive",
      "Signed by the Governor, Chapter 9 of the Acts of 2026"
    ])
    await tell("2026-12-28")
    expect(feed("u1")).toEqual([])
  })

  it("tells a sub-issue's followers too, and nobody twice", async () => {
    followSubIssue("u1", 5367, ["H1", "H2"])
    followSubIssue("u2", 5367, ["H1", "H2"])
    followSubIssue("u2", 5291, ["H2"])
    followSubIssue("u3", 5300, ["H9"])
    file("H2", "An Act on rent", ["2025-02-01", "House", "Referred"])
    await tell("2026-12-23", {
      carried: [match(), match({ bill: "H2", of: 1, sections: [["1", "3"]] })]
    })
    expect(feed("u1")).toHaveLength(1)
    expect(
      feed("u1")[0].items.map((item: any) => [item.name, item.through])
    ).toEqual([
      ["An Act to build homes", null],
      ["An Act on rent", "Zoning"]
    ])
    expect(feed("u2")).toHaveLength(1)
    expect(feed("u2")[0]).toMatchObject({
      header: "The budget: news of 2 proposals",
      path: "/issues/194/omnibus/budget",
      itemCount: 2
    })
    expect(feed("u3")).toEqual([])
  })

  it("tells of a proposal with no bill of its own, and says AI found it", async () => {
    store.set(`${subs("u4")}/thread-194-zoning-board-training`, {
      type: "thread",
      topicName: "thread-194-zoning-board-training",
      uid: "u4",
      billIds: [],
      added: [],
      threadLookup: {
        court: 194,
        billId: "zoning-board-training",
        title: "Training for zoning boards"
      }
    })
    followSubIssue("u5", 5291, [])
    await tell("2026-12-23", { inside: [trainingBoards] })
    for (const uid of ["u4", "u5"])
      expect(feed(uid)).toEqual([
        expect.objectContaining({
          header: "Training for zoning boards",
          path: "/issues/194/proposals/zoning-board-training",
          who: "Found by AI, which read this bill. Not checked by a person yet."
        })
      ])
    expect(feed("u4")[0].items[0]).toMatchObject({
      says: "This is in the budget.",
      differs: "",
      about: "It would train members."
    })
  })

  it("names a few of many and counts the rest", async () => {
    const ids = Array.from({ length: 8 }, (_, i) => `H${20 + i}`)
    ids.forEach(id =>
      file(id, `An Act on ${id}`, ["2025-02-01", "House", "Referred"])
    )
    followSubIssue("u2", 5367, ids)
    await tell("2026-12-23", { carried: ids.map(bill => match({ bill })) })
    expect(feed("u2")).toHaveLength(1)
    expect(feed("u2")[0].items).toHaveLength(5)
    expect(feed("u2")[0].itemCount).toBe(8)
  })

  const check = (holds: boolean): Check => ({
    bill: "H1",
    version: "H100",
    holds,
    by: "reader",
    on: "2026-12-24",
    why: ""
  })

  it("says a person has checked it, once one has", async () => {
    await tell("2026-12-25", { checks: [check(true)] })
    expect(feed("u1")[0].who).toBe("A person has checked this.")
  })

  it("corrects it for everyone who got it, once, if a person rules it out", async () => {
    await tell("2026-12-23")
    const ruledOut = { carried: [], checks: [check(false)] }
    followProposal("u2", "H1", ["H1"])
    await tell("2026-12-26", ruledOut)
    await tell("2026-12-27", ruledOut)
    expect(feed("u1")).toHaveLength(2)
    expect(feed("u1")[1]).toMatchObject({
      change: "wrong",
      header: "An Act to build homes",
      path: "/issues/194/proposals/H1",
      bodyText:
        "A correction: we told you that H.100, the House's version of the budget, has all or part of H.1. That was a mistake. A person has compared the two since, and they don't match."
    })
    expect(feed("u2")).toEqual([])
  })

  it("corrects only what an alert told of", async () => {
    file("H300", "An Act making appropriations", [
      "2026-12-27",
      "Executive",
      "Signed by the Governor, Chapter 9 of the Acts of 2026"
    ])
    await tell("2026-12-28", {
      carrier: FINAL,
      carried: [match(), match({ version: "H300" })],
      checks: [check(false)]
    })
    expect(feed("u1").map(({ change }) => change)).toEqual(["law"])
  })

  it("corrects what AI found in the bill itself too", async () => {
    followSubIssue("u5", 5291, [])
    await tell("2026-12-23", { inside: [trainingBoards] })
    await tell("2026-12-24", {
      inside: [trainingBoards],
      checks: [{ ...check(false), bill: trainingBoards.key }]
    })
    expect(feed("u5")).toHaveLength(2)
    expect(feed("u5")[1]).toMatchObject({
      header: "Training for zoning boards",
      bodyText:
        "A correction: we told you that H.100, the House's version of the budget, has all or part of this proposal. That was a mistake. A person has read that bill since, and it isn't there."
    })
  })

  it("tells two proposals with one title apart", async () => {
    followSubIssue("u2", 5367, ["H1", "H2"])
    file("H2", "An Act to build homes", ["2025-02-01", "House", "Referred"])
    await tell("2026-12-23", { carried: [match(), match({ bill: "H2" })] })
    expect(feed("u2")[0].items.map(({ name }: any) => name)).toEqual([
      "An Act to build homes (H.1)",
      "An Act to build homes (H.2)"
    ])
  })
})
