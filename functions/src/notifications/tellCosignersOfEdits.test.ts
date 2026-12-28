import { tellCosigners } from "./tellCosignersOfEdits"

/** A small stand-in for Firestore: documents by path, and the few ways the
 * function reads and writes them. */
const mockStore = new Map<string, any>()
jest.mock("../firebase", () => ({
  Timestamp: { now: () => "now" },
  db: {
    doc: (path: string) => ({
      create: async (data: any) => {
        if (mockStore.has(path))
          throw Object.assign(new Error("ALREADY_EXISTS"), { code: 6 })
        mockStore.set(path, data)
      }
    }),
    collectionGroup: (name: string) => {
      let paths = [...mockStore.keys()].filter(
        path => path.split("/").at(-2) === name
      )
      const query: any = {
        where: (field: string, _op: string, value: unknown) => {
          paths = paths.filter(path => mockStore.get(path)[field] === value)
          return query
        },
        select: () => query,
        get: async () => ({
          docs: paths.map(path => ({ data: () => mockStore.get(path) }))
        })
      }
      return query
    }
  }
}))

const testimony = {
  authorUid: "ana",
  authorDisplayName: "Ana Lee",
  authorRole: "user",
  billId: "H1",
  billTitle: "An Act to insure old roofs",
  court: 194,
  position: "endorse",
  version: 2
}
const edited = { ...testimony, version: 3 }
/** The author changes sides: the tally starts again at that version. */
const switched = { ...edited, position: "oppose", cosignsFromVersion: 3 }

const cosign = (uid: string, more: object = {}) =>
  mockStore.set(`users/${uid}/publishedTestimony/${uid}-cosign`, {
    authorUid: uid,
    cosignOfId: "t1",
    cosignOfVersion: 2,
    position: "endorse",
    ...more
  })
const feed = (uid: string) =>
  [...mockStore.entries()]
    .filter(([path]) => path.startsWith(`users/${uid}/userNotificationFeed/`))
    .map(([path, doc]) => ({ id: path.split("/").pop(), ...doc.notification }))

describe("tellCosigners", () => {
  // Cosigns on bills are behind a server-side switch (environment.ts).
  const original = process.env.BILL_COSIGNS
  beforeEach(() => {
    process.env.BILL_COSIGNS = "on"
    mockStore.clear()
    jest.spyOn(console, "log").mockImplementation(() => undefined)
  })
  afterEach(() => {
    if (original === undefined) delete process.env.BILL_COSIGNS
    else process.env.BILL_COSIGNS = original
    jest.restoreAllMocks()
  })

  it("tells each cosigner of an edit once", async () => {
    cosign("ben")
    cosign("cam", { cosignOfVersion: 1 })
    cosign("dee", { cosignOfId: "t2" })
    await tellCosigners("t1", testimony, edited)
    // The trigger can run twice for one edit.
    await tellCosigners("t1", testimony, edited)

    expect(feed("ben")).toEqual([
      {
        id: "cosignedEdit-t1-3",
        type: "cosignedEdit",
        header: "An Act to insure old roofs",
        billId: "H1",
        court: "194",
        subheader: "Ana Lee",
        authorUid: "ana",
        userRole: "user",
        testimonyId: "t1",
        version: 3,
        position: "endorse",
        signedVersion: 2,
        signedPosition: "endorse",
        carriesOver: true,
        timestamp: "now",
        delivered: false
      }
    ])
    expect(feed("cam")).toHaveLength(1)
    expect(feed("dee")).toHaveLength(0)
    expect(feed("ana")).toHaveLength(0)
  })

  it("says that a cosign does not carry over when the author changes sides", async () => {
    cosign("ben")
    await tellCosigners("t1", testimony, switched)
    expect(feed("ben")).toMatchObject([
      { position: "oppose", signedPosition: "endorse", carriesOver: false }
    ])
  })

  it("leaves out those who signed before the author last changed sides, until they change again", async () => {
    cosign("ben")
    cosign("cam", { cosignOfVersion: 3, position: "oppose" })
    await tellCosigners("t1", switched, { ...switched, version: 4 })
    expect(feed("ben")).toHaveLength(0)
    expect(feed("cam")).toHaveLength(1)

    await tellCosigners(
      "t1",
      { ...switched, version: 4 },
      { ...testimony, version: 5, cosignsFromVersion: 5 }
    )
    expect(feed("ben")).toMatchObject([
      { position: "endorse", signedPosition: "endorse", carriesOver: false }
    ])
    expect(feed("cam")).toHaveLength(2)
  })

  it("does not tell someone who has already cosigned the new version", async () => {
    cosign("ben", { cosignOfVersion: 3 })
    await tellCosigners("t1", testimony, edited)
    expect(feed("ben")).toHaveLength(0)
  })

  it.each([
    ["a write that is no new version", testimony, {}],
    ["testimony on a ballot question", edited, { ballotQuestionId: "25-14" }],
    ["testimony to a conference", edited, { conferenceId: "S1-H2" }],
    ["a cosign whose note was edited", edited, { cosignOfId: "t0" }]
  ])("tells nobody of %s", async (_, after, more) => {
    cosign("ben")
    await tellCosigners("t1", testimony, { ...after, ...more })
    expect(feed("ben")).toHaveLength(0)
  })

  it.each([[undefined], ["off"], ["true"]])(
    "does nothing while BILL_COSIGNS is %s",
    async value => {
      if (value === undefined) delete process.env.BILL_COSIGNS
      else process.env.BILL_COSIGNS = value
      cosign("ben")
      await tellCosigners("t1", testimony, edited)
      expect(feed("ben")).toHaveLength(0)
    }
  )
})
