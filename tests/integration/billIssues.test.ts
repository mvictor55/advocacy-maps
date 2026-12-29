/**
 * @jest-environment node
 */
import { updatePlaces } from "../../functions/src/billIssues/updateBillIssues"
// Imported for its side effect: it registers the search config of bills.
import "../../functions/src/bills/search"
import { db, Timestamp } from "../../functions/src/firebase"
import { createClient } from "../../functions/src/search/client"
import { configForAlias } from "../../functions/src/search/config"
import { SearchIndexer } from "../../functions/src/search/SearchIndexer"
import { TOP_VALUES } from "../../functions/src/shared"
import { readLists } from "../../functions/src/shared/sortedBills/lists"

jest.setTimeout(60000)

/**
 * The bill search's filter by issue, from the bills in the database to the
 * answers of the search server: the daily job stores each bill's issues, the
 * index takes them, and a search can filter by them.
 *
 * The bills are of the 195th session, which has none in the test data, so the
 * job reads and writes these alone. Its parts come from the standing list.
 * The index is a collection of its own, apart from the site's.
 */

const COURT = 195
const alias = "billIssuesTest"

const client = createClient()
const config = { ...configForAlias("bills")!, alias }
const indexer = new SearchIndexer(config)

const bill = (court: number, id: string, fields: object = {}) => ({
  path: `generalCourts/${court}/bills/${id}`,
  data: {
    id,
    court,
    content: {
      Title: `An Act about ${id}`,
      Pinslip: null,
      PrimarySponsor: null,
      Cosponsors: []
    },
    history: [],
    ...fields
  }
})
const titled = (Title: string) => ({
  content: { Title, Pinslip: null, PrimarySponsor: null, Cosponsors: [] }
})
const inCommittee = (id: string) => ({
  currentCommittee: { id, name: `Committee ${id}` }
})

const hearing = (
  eventId: number,
  court: number,
  year: number,
  CommitteeCode: string,
  bills: { BillNumber: string; Title: string }[]
) => ({
  path: `events/hearing-${eventId}`,
  data: {
    id: `hearing-${eventId}`,
    type: "hearing",
    startsAt: Timestamp.fromMillis(Date.UTC(year, 5, 3, 14)),
    fetchedAt: Timestamp.fromMillis(0),
    content: {
      EventId: eventId,
      EventDate: `${year}-06-03T10:00:00`,
      StartTime: `${year}-06-03T10:00:00`,
      Description: "Test hearing",
      Name: "Test committee",
      Status: "Completed",
      HearingHost: { CommitteeCode, GeneralCourtNumber: court },
      Location: {
        AddressLine1: null,
        AddressLine2: null,
        City: null,
        LocationName: null,
        State: null,
        ZipCode: null
      },
      HearingAgendas: [
        {
          Topic: "Test",
          DocumentsInAgenda: bills.map(b => ({
            ...b,
            GeneralCourtNumber: court,
            PrimarySponsor: null
          })),
          StartTime: "",
          EndTime: ""
        }
      ],
      RescheduledHearing: null
    }
  }
})

/** A bill of the session before, sorted under "Home, property and flood
 * insurance". A new one of the same title goes there too. */
const lastSessions = readLists(194).find(b => b.place?.part === 5372)!

const docs = [
  hearing(990001, COURT, 2027, "J28", [
    { BillNumber: "H9901", Title: "An Act about H9901" }
  ]),
  bill(COURT, "H9901", { hearingIds: ["hearing-990001"] }),
  // A later number, placed through the bill it came from.
  bill(COURT, "H9902", {
    history: [
      { Date: "2027-07-01", Branch: "House", Action: "New draft of H9901" }
    ]
  }),
  bill(COURT, "H9903", {
    ...titled(lastSessions.title),
    ...inCommittee("J11")
  }),
  bill(COURT, "H9904"),
  // A session whose bills have not been placed.
  bill(193, "H9905", {
    topics: [{ category: "Taxation", topic: "Sales tax" }]
  })
]
const billPaths = docs.map(d => d.path).filter(path => path.includes("/bills/"))

const placesOf = async (id: string) =>
  (await db.doc(`generalCourts/${COURT}/bills/${id}`).get()).get("issuePlaces")

const search = async (params: object) => {
  const { hits, facet_counts } = await client
    .collections(indexer.targetCollectionName)
    .documents()
    .search({ q: "*", query_by: "title", ...params } as any)
  return {
    found: (hits ?? []).map(h => (h.document as { id: string }).id).sort(),
    counts: Object.fromEntries(
      (facet_counts ?? []).flatMap(f =>
        f.counts.map(({ value, count }) => [value, count])
      )
    )
  }
}
const under = async (...values: string[]) =>
  (await search({ filter_by: `issues:=[${values.map(v => `\`${v}\``)}]` }))
    .found

beforeAll(async () => {
  for (const { path, data } of docs) await db.doc(path).set(data)
})

afterAll(async () => {
  await client
    .collections(indexer.targetCollectionName)
    .delete()
    .catch(() => undefined)
  for (const { path } of docs) await db.doc(path).delete()
  await db.terminate()
})

describe("a bill's issues", () => {
  it("are stored on the bill, once, by the daily job", async () => {
    expect(await updatePlaces(COURT, { dryRun: true })).toEqual({
      bills: 4,
      placed: 3,
      withoutPart: 2,
      changed: 4
    })
    expect(await placesOf("H9901")).toBeUndefined()

    await updatePlaces(COURT)
    expect(await placesOf("H9901")).toEqual([{ issue: "housing", part: null }])
    expect(await placesOf("H9902")).toEqual([{ issue: "housing", part: null }])
    expect(await placesOf("H9903")).toEqual([
      { issue: "insurance", part: 5372 }
    ])
    expect(await placesOf("H9904")).toEqual([])
    // The rest of the bill is as it was.
    const { content } = (await db.doc(billPaths[0]).get()).data()!
    expect(content.Title).toBe("An Act about H9901")

    expect(await updatePlaces(COURT)).toMatchObject({ changed: 0 })
  })

  describe("in the search index", () => {
    beforeAll(async () => {
      for (const path of billPaths) {
        const after = await db.doc(path).get()
        const before = await db.doc(`${path}-before`).get()
        await indexer.syncDocument({ before, after } as any)
      }
    })

    it("can be filtered by at each level", async () => {
      expect(await under("housing")).toEqual(["195-H9901", "195-H9902"])
      expect(await under("housing/housing")).toEqual(["195-H9901", "195-H9902"])
      expect(await under("work")).toEqual(["195-H9903"])
      expect(await under("work/insurance")).toEqual(["195-H9903"])
      expect(await under("work/insurance/5372")).toEqual(["195-H9903"])
      expect(await under("work/insurance/537")).toEqual([])
      expect(await under("housing/housing", "work/insurance/5372")).toEqual([
        "195-H9901",
        "195-H9902",
        "195-H9903"
      ])
    })

    it('have "No issue yet" for the bills looked at and in none', async () => {
      expect(await under("none")).toEqual(["195-H9904"])
    })

    it("are counted, as keys", async () => {
      const { counts } = await search({ facet_by: "issues" })
      expect(counts).toEqual({
        housing: 2,
        "housing/housing": 2,
        work: 1,
        "work/insurance": 1,
        "work/insurance/5372": 1,
        none: 1
      })
    })

    it("say which sessions have been placed", async () => {
      // As the website asks it (components/search/bills/issueIndex.ts).
      const { counts } = await search({
        filter_by: `issues:=[${TOP_VALUES.join(",")}]`,
        facet_by: "court",
        per_page: 0
      })
      expect(counts).toEqual({ [COURT]: 4 })
      // The other session's bill is there, under its topic.
      const { found } = await search({
        filter_by: "court:=193 && topics.lvl1:=[`Taxation > Sales tax`]"
      })
      expect(found).toEqual(["193-H9905"])
    })
  })
})
