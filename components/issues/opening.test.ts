/** @jest-environment node */

/**
 * Which session /issues opens on, with the 2027–2028 session added to what
 * MAPLE knows of and without it. The session is added here only
 * (sessions.fixture.ts), and no test reaches a database: the count of a
 * session's bills is a stand-in.
 */
const mockFetch = jest.fn()
const mockLoadCatalog = jest.fn(async (court: number) => ({ court }))
const mockSearch = jest.fn(async () => null)

/** The modules as they load with the next session known of, or not. */
const load = (next: boolean) => {
  jest.resetModules()
  jest.doMock("../../functions/src/shared/constants", () =>
    require("./sessions.fixture").sessions({ next })
  )
  jest.doMock("../firebase", () => ({
    app: { options: { projectId: "demo" } }
  }))
  jest.doMock("components/featureFlags", () => ({
    flags: () => ({ issuePages: true })
  }))
  jest.doMock("./catalog", () => ({ loadCatalog: mockLoadCatalog }))
  jest.doMock("./searchProposals", () => ({ searchProposals: mockSearch }))
  jest.doMock("./IssueCatalog", () => ({ IssueCatalog: () => null }))
  jest.doMock("./IssueBetaBanner", () => ({ IssueBetaBanner: () => null }))
  jest.doMock("../page", () => ({ createPage: (page: unknown) => page }))
  jest.doMock("next-i18next/serverSideTranslations", () => ({
    serverSideTranslations: async () => ({})
  }))
  return {
    session: require("./session") as typeof import("./session"),
    opening: require("./opening") as typeof import("./opening"),
    page: require("../../pages/issues/index") as {
      getServerSideProps: (ctx: unknown) => Promise<any>
    }
  }
}

/** The database's answer to a count of the bills committees have. */
const counted = (count: number) => ({
  ok: true,
  json: async () => [
    {
      result: { aggregateFields: { bills: { integerValue: String(count) } } },
      readTime: ""
    }
  ]
})

const visit = (
  page: ReturnType<typeof load>["page"],
  query: Record<string, string> = {}
) =>
  page.getServerSideProps({
    query,
    locale: "en",
    res: { setHeader: jest.fn() }
  })

const realFetch = global.fetch
beforeEach(() => {
  mockFetch.mockReset()
  mockLoadCatalog.mockClear()
  global.fetch = mockFetch as unknown as typeof fetch
  jest.spyOn(console, "error").mockImplementation(() => undefined)
})
afterEach(() => jest.restoreAllMocks())
afterAll(() => {
  global.fetch = realFetch
})

describe("with one session of issue pages, as now", () => {
  it("opens on it, counts nothing, and names no session in the address", async () => {
    const { session, opening, page } = load(false)
    expect(session.issueSessions).toEqual([194])
    expect(await opening.openingSession()).toEqual({
      court: 194,
      awaited: null
    })
    expect(session.catalogHref(194)).toBe("/issues")
    expect(session.catalogHref(194, { hash: "topic-work" })).toBe(
      "/issues#topic-work"
    )
    expect(session.catalogHref(193, { q: "rent" })).toBe(
      "/issues?session=193&q=rent"
    )

    const { props } = await visit(page)
    expect(mockLoadCatalog).toHaveBeenCalledWith(194, { counts: true })
    expect(props.awaited).toBeNull()
    expect(mockFetch).not.toHaveBeenCalled()
  })
})

describe("once the 2027–2028 session is added", () => {
  it("has pages for both, and every address says which it means", () => {
    const { session } = load(true)
    expect(session.issueSessions).toEqual([195, 194])
    expect(session.sessionYears(195)).toBe("2027–2028")
    expect(session.catalogHref(195)).toBe("/issues?session=195")
    expect(session.catalogHref(194)).toBe("/issues?session=194")
    expect(session.catalogHref(194, { q: "rent", hash: "found" })).toBe(
      "/issues?session=194&q=rent#found"
    )
  })

  it("opens on 2025–2026 while the new session's bills are awaited", async () => {
    const { opening, page } = load(true)
    mockFetch.mockResolvedValue(counted(12))

    expect(await opening.openingSession()).toEqual({ court: 194, awaited: 195 })
    // It asks how many of the new session's bills a committee has, and to
    // count no further than it needs.
    const [url, init] = mockFetch.mock.calls[0]
    expect(url).toMatch(/\/generalCourts\/195:runAggregationQuery$/)
    const { structuredAggregationQuery: asked } = JSON.parse(init.body)
    expect(asked.structuredQuery.from).toEqual([{ collectionId: "bills" }])
    expect(asked.structuredQuery.where.fieldFilter).toEqual({
      field: { fieldPath: "currentCommittee.id" },
      op: "GREATER_THAN",
      value: { stringValue: "" }
    })
    expect(asked.aggregations).toEqual([
      { alias: "bills", count: { upTo: String(opening.NEW_SESSION_BILLS) } }
    ])

    // /issues alone shows last session's issues, and is told why.
    const plain = await visit(page)
    expect(mockLoadCatalog).toHaveBeenLastCalledWith(194, { counts: true })
    expect(plain.props.awaited).toBe(195)

    // Either session can still be asked for by name.
    const named = await visit(page, { session: "195" })
    expect(mockLoadCatalog).toHaveBeenLastCalledWith(195, { counts: true })
    expect(named.props.awaited).toBe(195)
    await visit(page, { session: "194" })
    expect(mockLoadCatalog).toHaveBeenLastCalledWith(194, { counts: true })
    expect(await visit(page, { session: "193" })).toEqual({ notFound: true })
  })

  it("opens on the new session once enough of its bills are with a committee", async () => {
    const { opening } = load(true)
    mockFetch.mockResolvedValue(counted(opening.NEW_SESSION_BILLS - 1))
    expect((await opening.openingSession()).court).toBe(194)

    const second = load(true)
    mockFetch.mockResolvedValue(counted(second.opening.NEW_SESSION_BILLS))
    expect(await second.opening.openingSession()).toEqual({
      court: 195,
      awaited: null
    })
    const { props } = await visit(second.page)
    expect(mockLoadCatalog).toHaveBeenLastCalledWith(195, { counts: true })
    expect(props.awaited).toBeNull()
    // Last session is still there by name, and says nothing is awaited.
    const last = await visit(second.page, { session: "194" })
    expect(mockLoadCatalog).toHaveBeenLastCalledWith(194, { counts: true })
    expect(last.props.awaited).toBeNull()
  })

  it("counts again after ten minutes while short, and never once it has them", async () => {
    const { opening } = load(true)
    const start = Date.parse("2027-02-01T12:00:00-05:00")
    const minutes = (n: number) => start + n * 60 * 1000

    mockFetch.mockResolvedValue(counted(0))
    expect((await opening.openingSession(start)).court).toBe(194)
    expect((await opening.openingSession(minutes(9))).court).toBe(194)
    expect(mockFetch).toHaveBeenCalledTimes(1)

    mockFetch.mockResolvedValue(counted(5000))
    expect((await opening.openingSession(minutes(10))).court).toBe(195)
    expect(mockFetch).toHaveBeenCalledTimes(2)

    // A session does not lose its bills: it is not asked again.
    mockFetch.mockResolvedValue(counted(0))
    expect((await opening.openingSession(minutes(600))).court).toBe(195)
    expect(mockFetch).toHaveBeenCalledTimes(2)
  })

  it.each([
    ["the database refuses", { ok: false, status: 403 }],
    ["the answer has no count", { ok: true, json: async () => [{}] }]
  ])(
    "stays on 2025–2026 where %s, and asks again the next time",
    async (_why, answer) => {
      const { opening } = load(true)
      mockFetch.mockResolvedValueOnce(answer)
      expect(await opening.openingSession()).toEqual({
        court: 194,
        awaited: 195
      })
      expect(console.error).toHaveBeenCalled()

      mockFetch.mockResolvedValueOnce(counted(opening.NEW_SESSION_BILLS))
      expect((await opening.openingSession()).court).toBe(195)
    }
  )

  it("stays on 2025–2026 where the database cannot be reached", async () => {
    const { opening } = load(true)
    mockFetch.mockRejectedValueOnce(new Error("offline"))
    expect((await opening.openingSession()).court).toBe(194)
  })
})
