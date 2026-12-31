import { getBallotRecords } from "../db/ballotRecords"
import {
  readHistories,
  readInCommittee,
  readWithLater,
  toThreadBill
} from "./histories"

jest.mock("../db/ballotRecords", () => ({ getBallotRecords: jest.fn() }))
const ballotRecords = getBallotRecords as jest.Mock

const text = (stringValue: string) => ({ stringValue })

/** A bill's document as Firestore's REST API writes it. */
const doc = (id: string, title: string, history: [string, string][]) => ({
  name: `projects/demo/databases/(default)/documents/generalCourts/194/bills/${id}`,
  fields: {
    id: text(id),
    content: { mapValue: { fields: { Title: text(title) } } },
    history: {
      arrayValue: {
        values: history.map(([Date, Action]) => ({
          mapValue: {
            fields: {
              Date: text(Date),
              Action: text(Action),
              Branch: text("House")
            }
          }
        }))
      }
    }
  }
})

const store = new Map(
  [
    doc("H1", " An Act about ponds ", [
      ["2025-02-01", "Referred to the committee on Ponds"],
      ["2025-06-01", "Accompanied a new draft, see H4"]
    ]),
    doc("H2", "An Act about roads", [
      ["2025-06-01", "Accompanied a study order, see H9"]
    ]),
    doc("H4", "An Act about ponds", [
      ["2025-06-01", "New draft of H1"],
      ["2025-07-01", "New draft substituted, see H5"]
    ]),
    doc("H5", "An Act about ponds", [["2025-07-01", "New draft of H4"]]),
    doc("H9", "Study Order", [["2025-06-01", "Accompanied by H2"]]),
    doc("H10", "A Law about lakes", [
      [
        "2026-02-05",
        "Referred to the Special Joint Committee on Initiative Petitions"
      ]
    ])
  ].map(d => [d.name.split("/").pop()!, d])
)

/** Answers a batch as the API does: a document for each bill it has. */
const fetchMock = jest.fn(async (_url: string, init: { body: string }) => {
  const { documents } = JSON.parse(init.body) as { documents: string[] }
  return {
    ok: true,
    json: async () =>
      documents.map(name => {
        const found = store.get(name.split("/").pop()!)
        return found ? { found } : { missing: name }
      })
  }
})

beforeEach(() => {
  fetchMock.mockClear()
  ballotRecords.mockReset()
  ;(global as any).fetch = fetchMock
})

const asked = () =>
  fetchMock.mock.calls.map(([, init]) =>
    (JSON.parse(init.body).documents as string[]).map(n => n.split("/").pop())
  )

describe("toThreadBill", () => {
  it("reads a bill's id, title, actions and latest date", () => {
    expect(toThreadBill(store.get("H1")!)).toEqual({
      id: "H1",
      title: "An Act about ponds",
      actions: [
        "Referred to the committee on Ponds",
        "Accompanied a new draft, see H4"
      ],
      lastDate: "2025-06-01",
      dates: ["2025-02-01", "2025-06-01"],
      branches: ["House", "House"],
      testimony: 0,
      cosigns: 0,
      city: null,
      committee: null,
      approval: null,
      proposal: null,
      apart: null,
      picked: null
    })
  })

  it("reads a bill with no history yet", () => {
    expect(toThreadBill({ name: "a/b/H7", fields: {} })).toEqual({
      id: "H7",
      title: "",
      actions: [],
      lastDate: null,
      dates: [],
      branches: [],
      testimony: 0,
      cosigns: 0,
      city: null,
      committee: null,
      approval: null,
      proposal: null,
      apart: null,
      picked: null
    })
  })

  it("reads how much testimony a bill has, and the town it is listed under", () => {
    expect(
      toThreadBill({
        name: "a/b/H8",
        fields: {
          testimonyCount: { integerValue: "3" },
          cosignCount: { integerValue: "7" },
          city: { stringValue: "Millbrook" }
        }
      })
    ).toMatchObject({ testimony: 3, cosigns: 7, city: "Millbrook" })
  })

  it("reads the bills with its text, where the daily job has saved them", () => {
    const saved = { arrayValue: { values: [text("H8"), text("S3")] } }
    expect(
      toThreadBill({ name: "a/b/H8", fields: { proposal: saved } }).proposal
    ).toEqual(["H8", "S3"])
  })

  it("reads what AI picked and what was told apart, where the server saved them", () => {
    const fields = {
      subIssues: {
        mapValue: {
          fields: {
            picks: {
              arrayValue: {
                values: [
                  { mapValue: { fields: { id: { integerValue: "5367" } } } }
                ]
              }
            }
          }
        }
      },
      apart: {
        arrayValue: {
          values: [
            {
              mapValue: {
                fields: { bill: text("S3"), checked: { booleanValue: false } }
              }
            }
          ]
        }
      }
    }
    expect(toThreadBill({ name: "a/b/H8", fields })).toMatchObject({
      picked: { kind: null, places: [{ issue: "housing", part: 5367 }] },
      apart: [{ bill: "S3", checked: false }]
    })
  })
})

describe("readHistories", () => {
  it("asks for each bill once, and for no bill's text", async () => {
    const bills = await readHistories(194, ["H1", "H2", "H1", "H3"])
    expect([...bills.keys()]).toEqual(["H1", "H2"])
    expect(asked()).toEqual([["H1", "H2", "H3"]])
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toMatch(/documents:batchGet$/)
    expect(JSON.parse(init.body)).toMatchObject({
      documents: expect.arrayContaining([
        expect.stringMatching(/\/generalCourts\/194\/bills\/H1$/)
      ]),
      mask: {
        fieldPaths: [
          "id",
          "content.Title",
          "content.Pinslip",
          "content.LegislationTypeName",
          "history",
          "testimonyCount",
          "cosignCount",
          "city",
          "currentCommittee.id",
          "proposal",
          "apart",
          "subIssues.kind",
          "subIssues.picks"
        ]
      }
    })
  })

  it("asks a few hundred at a time", async () => {
    const ids = Array.from({ length: 450 }, (_, i) => `S${i + 1}`)
    await readHistories(194, ids)
    expect(asked().map(batch => batch.length)).toEqual([200, 200, 50])
  })

  it("asks for nothing that is not a bill's id", async () => {
    await readHistories(194, ["H1/../x", ""])
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("fails where the database refuses", async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 403 } as any)
    await expect(readHistories(194, ["H1"])).rejects.toThrow("403")
  })
})

describe("readInCommittee", () => {
  it("asks for the bills the committees have now, and for no bill's text", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => [{ document: store.get("H2") }, { readTime: "" }]
    } as any)
    const bills = await readInCommittee(194, ["J44", "J46"])
    expect([...bills.keys()]).toEqual(["H2"])
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toMatch(/\/generalCourts\/194:runQuery$/)
    const { structuredQuery } = JSON.parse(init.body)
    expect(structuredQuery.where.fieldFilter).toMatchObject({
      field: { fieldPath: "currentCommittee.id" },
      op: "IN",
      value: {
        arrayValue: { values: [{ stringValue: "J44" }, { stringValue: "J46" }] }
      }
    })
    expect(structuredQuery.select.fields).toContainEqual({
      fieldPath: "history"
    })
  })
})

describe("readWithLater", () => {
  it("does not read again what it is given, and follows it too", async () => {
    const read = new Map([["H1", toThreadBill(store.get("H1")!)]])
    const bills = await readWithLater(194, ["H2"], read)
    expect([...bills.keys()].sort()).toEqual(["H1", "H2", "H4", "H5"])
    expect(asked()).toEqual([["H2"], ["H4"], ["H5"]])
  })

  it("follows lineage to the bills it leads to, and not to study orders", async () => {
    const bills = await readWithLater(194, ["H1", "H2"])
    expect([...bills.keys()]).toEqual(["H1", "H2", "H4", "H5"])
    expect(asked()).toEqual([["H1", "H2"], ["H4"], ["H5"]])
  })

  it("reads the rest of a proposal, and goes back to what it came from", async () => {
    // A new session's, where each bill's document says what has its text.
    const pair = doc("S8", "An Act about bridges", [])
    Object.assign(pair.fields, {
      proposal: { arrayValue: { values: [text("H8"), text("S8")] } }
    })
    store.set("S8", pair)
    store.set("H8", doc("H8", "Bridges", [["2027-06-01", "New draft of H1"]]))
    const bills = await readWithLater(195, ["S8"])
    expect([...bills.keys()].sort()).toEqual(["H1", "H4", "H5", "H8", "S8"])
    expect(asked().slice(0, 3)).toEqual([["S8"], ["H8"], ["H1"]])
    store.delete("S8")
    store.delete("H8")
  })

  it("does not ask twice for a bill MAPLE has no copy of", async () => {
    store.set(
      "H6",
      doc("H6", "An Act about bridges", [
        ["2025-06-01", "Accompanied a new draft, see H77"]
      ])
    )
    await readWithLater(194, ["H6"])
    expect(asked()).toEqual([["H6"], ["H77"]])
    store.delete("H6")
  })
})

describe("the ballot question of an initiative petition", () => {
  const question = {
    id: "25-00",
    electionYear: 2026,
    ballotStatus: "rejected",
    ballotQuestionNumber: 7
  }

  it("is read for petitions alone", async () => {
    ballotRecords.mockResolvedValue(new Map([["H10", question]]))
    const bills = await readHistories(194, ["H1", "H10"])
    expect(ballotRecords).toHaveBeenCalledWith(194)
    expect(bills.get("H10")?.ballot).toEqual(question)
    expect(bills.get("H1")).not.toHaveProperty("ballot")
    ballotRecords.mockClear()
    await readHistories(194, ["H1", "H2"])
    expect(ballotRecords).not.toHaveBeenCalled()
  })

  it("is left unknown where it can't be read", async () => {
    ballotRecords.mockRejectedValue(new Error("offline"))
    const bills = await readHistories(194, ["H10"])
    expect(bills.get("H10")?.ballot).toBeNull()
  })
})
