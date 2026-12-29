import { updateIssues, updatePlaces } from "./updateBillIssues"

/** A small stand-in for Firestore: documents by path, and the few ways the
 * job reads and writes them. */
const mockStore = new Map<string, any>()
const mockSelected: string[][] = []
jest.mock("../firebase", () => {
  const pick = (data: any, path: string) =>
    path.split(".").reduce((at, key) => at?.[key], data)
  const query = (paths: () => string[]) => {
    const q: any = {
      where: (field: string, _op: string, value: any) =>
        query(() =>
          paths().filter(path => pick(mockStore.get(path), field) === value)
        ),
      select: (...fields: string[]) => {
        mockSelected.push(fields)
        return q
      },
      get: async () => ({
        docs: paths().map(path => ({
          id: path.split("/").pop(),
          get: (field: string) => pick(mockStore.get(path), field)
        }))
      })
    }
    return q
  }
  return {
    db: {
      doc: (path: string) => ({ path }),
      collection: (path: string) =>
        query(() =>
          [...mockStore.keys()].filter(
            k => k.split("/").slice(0, -1).join("/") === path
          )
        ),
      bulkWriter: () => ({
        onWriteError: () => undefined,
        update: async ({ path }: { path: string }, fields: any) => {
          mockStore.set(path, { ...mockStore.get(path), ...fields })
        },
        close: async () => undefined
      })
    }
  }
})

const file = (id: string, fields: object = {}) =>
  mockStore.set(`generalCourts/194/bills/${id}`, {
    id,
    content: { Title: `An Act about ${id}`, DocumentText: "Long." },
    history: [],
    ...fields
  })
const placesOf = (id: string) =>
  mockStore.get(`generalCourts/194/bills/${id}`).issuePlaces

describe("the daily job for bills' issues", () => {
  const original = process.env.BILL_ISSUES
  let log: jest.SpyInstance
  beforeEach(() => {
    process.env.BILL_ISSUES = "on"
    mockStore.clear()
    mockSelected.length = 0
    log = jest.spyOn(console, "log").mockImplementation(() => undefined)
    mockStore.set("events/hearing-9001", {
      type: "hearing",
      startsAt: { toMillis: () => Date.UTC(2025, 5, 3, 14) },
      content: {
        EventId: 9001,
        HearingHost: { CommitteeCode: "J14", GeneralCourtNumber: 194 },
        HearingAgendas: [
          { DocumentsInAgenda: [{ BillNumber: "H5000", Title: "Roofs" }] },
          { DocumentsInAgenda: null }
        ]
      }
    })
    mockStore.set("events/session-1", { type: "session", content: {} })
    // Under no hearing's number, and sorted under zoning
    // (functions/src/shared/sortedBills/194/housing.txt).
    file("H5000", { hearingIds: ["hearing-9001"] })
    file("H9002", { currentCommittee: { id: "J26" } })
    file("H9003")
  })
  afterEach(() => {
    if (original === undefined) delete process.env.BILL_ISSUES
    else process.env.BILL_ISSUES = original
    jest.restoreAllMocks()
  })

  it.each([[undefined], ["off"], ["true"]])(
    "reads and writes nothing while BILL_ISSUES is %s",
    async value => {
      if (value === undefined) delete process.env.BILL_ISSUES
      else process.env.BILL_ISSUES = value
      const before = new Map(mockStore)
      await updateIssues(194)
      expect(mockStore).toEqual(before)
      expect(mockSelected).toEqual([])
    }
  )

  it("stores each bill's places, and says so of a bill with none", async () => {
    await updateIssues(194)
    expect(placesOf("H5000")).toEqual([
      { issue: "housing", part: 5367 },
      { issue: "schools", part: null }
    ])
    expect(placesOf("H9002")).toEqual([{ issue: "taxes", part: null }])
    // Looked at, and under no issue: not the same as not looked at yet.
    expect(placesOf("H9003")).toEqual([])
    // The rest of the bill is as it was.
    expect(mockStore.get("generalCourts/194/bills/H5000").content.Title).toBe(
      "An Act about H5000"
    )
    expect(log).toHaveBeenCalledWith(
      "2 of 3 bills of the 194th session are under an issue " +
        "(1 of them under no part of it); 3 changed"
    )
  })

  it("never reads a bill's text", async () => {
    await updateIssues(194)
    expect(mockSelected).toHaveLength(2)
    for (const fields of mockSelected) {
      expect(fields.length).toBeGreaterThan(0)
      expect(fields).not.toContain("content")
      expect(fields).not.toContain("content.DocumentText")
    }
  })

  it("writes only what changed, and takes off what no longer holds", async () => {
    await updateIssues(194)
    expect(await updatePlaces(194)).toMatchObject({ changed: 0 })

    // H9002's committee is done with it.
    file("H9002", { issuePlaces: placesOf("H9002") })
    expect(await updatePlaces(194, { dryRun: true })).toEqual({
      bills: 3,
      placed: 1,
      withoutPart: 0,
      changed: 1
    })
    expect(placesOf("H9002")).toHaveLength(1)
    expect(await updatePlaces(194)).toMatchObject({ changed: 1 })
    expect(placesOf("H9002")).toEqual([])
  })

  it("does not take a session the issues have not been read for", async () => {
    await expect(updatePlaces(193)).rejects.toThrow("193")
  })
})
