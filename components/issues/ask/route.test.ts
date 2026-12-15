import type { NextApiRequest, NextApiResponse } from "next"
import handler from "../../../pages/api/issues/ask"
import { loadRecords } from "./context"
import { resetCounts } from "./limits"

const mockFlags = { issuePages: true }
jest.mock("../../featureFlags", () => ({ flags: () => mockFlags }))
jest.mock("./context", () => ({
  ...jest.requireActual("./context"),
  loadRecords: jest.fn(),
  buildMessages: jest.fn(() => [{ role: "user", content: "x" }])
}))
jest.mock("../../db/bills", () => ({ getBill: jest.fn() }))
jest.mock("../../db/events", () => ({ timeZone: "America/New_York" }))
jest.mock("../load", () => ({ loadIssuePage: jest.fn() }))

const call = async (over: Partial<NextApiRequest> & { address?: string }) => {
  const out: { status: number; body: any } = { status: 200, body: undefined }
  const res = {
    setHeader: jest.fn(),
    status(code: number) {
      out.status = code
      return res
    },
    json(body: unknown) {
      out.body = body
      return res
    },
    end() {
      return res
    }
  } as unknown as NextApiResponse
  await handler(
    {
      method: "POST",
      headers: {
        host: "maple.test",
        origin: "https://maple.test",
        "x-forwarded-for": over.address ?? "203.0.113.7",
        ...over.headers
      },
      body: { court: 194, id: "ponds", question: "Which bills moved?" },
      ...over
    } as NextApiRequest,
    res
  )
  return out
}

const answer = (text: string) => ({
  ok: true,
  status: 200,
  json: async () => ({ choices: [{ message: { content: text } }] })
})

let ids = 0
beforeEach(() => {
  jest.resetAllMocks()
  resetCounts()
  mockFlags.issuePages = true
  process.env.ASSEMBLYAI_API_KEY = "test-key"
  process.env.ASK_DAILY_PER_VISITOR = "2"
  // A new issue each test, so no test reads another's cached records.
  ;(loadRecords as jest.Mock).mockResolvedValue({ page: {}, summaries: {} })
  global.fetch = jest.fn(async () => answer("They moved [S.20].")) as any
})
const fresh = () => ({
  court: 194,
  id: `ponds-${++ids}`,
  question: "Which moved?"
})

afterAll(() => {
  delete process.env.ASSEMBLYAI_API_KEY
  delete process.env.ASK_DAILY_PER_VISITOR
})

describe("/api/issues/ask", () => {
  it("is not found with issue pages off", async () => {
    mockFlags.issuePages = false
    expect((await call({ method: "GET" })).status).toBe(404)
  })

  it("says it is off with no key, and answers nothing", async () => {
    delete process.env.ASSEMBLYAI_API_KEY
    expect((await call({ method: "GET" })).body).toEqual({ on: false })
    expect((await call({ body: fresh() })).status).toBe(503)
    expect(fetch).not.toHaveBeenCalled()
  })

  it("says it is on, and how many questions the visitor has left", async () => {
    expect((await call({ method: "GET" })).body).toEqual({
      on: true,
      remaining: 2
    })
  })

  it("answers a question from the site's own page", async () => {
    const out = await call({ body: fresh() })
    expect(out).toEqual({
      status: 200,
      body: { text: "They moved [S.20].", remaining: 1 }
    })
    const [url, init] = (fetch as jest.Mock).mock.calls[0]
    expect(url).toContain("llm-gateway.assemblyai.com")
    expect(init.headers.authorization).toBe("test-key")
    expect(JSON.parse(init.body).model).toBe("claude-opus-5-5")
  })

  it("takes out the asterisks of an answer that marks emphasis", async () => {
    ;(fetch as jest.Mock).mockResolvedValueOnce(
      answer("**14 bills** advanced.\n- **Ways and Means** [S.20]")
    )
    expect((await call({ body: fresh() })).body.text).toBe(
      "14 bills advanced.\n- Ways and Means [S.20]"
    )
  })

  it("turns away a question from another site", async () => {
    const out = await call({
      body: fresh(),
      headers: { host: "maple.test", origin: "https://elsewhere.test" }
    })
    expect(out.status).toBe(403)
    expect(fetch).not.toHaveBeenCalled()
  })

  it("turns away a question that is missing, too short or too long", async () => {
    for (const question of [undefined, "hi", "x".repeat(601)])
      expect((await call({ body: { ...fresh(), question } })).status).toBe(400)
    expect(fetch).not.toHaveBeenCalled()
  })

  it("is not found for an issue that isn't written, without counting it", async () => {
    ;(loadRecords as jest.Mock).mockResolvedValue(null)
    expect((await call({ body: fresh() })).status).toBe(404)
    expect((await call({ method: "GET" })).body.remaining).toBe(2)
  })

  it("stops a visitor at the day's limit, and not other visitors", async () => {
    await call({ body: fresh() })
    await call({ body: fresh() })
    const third = await call({ body: fresh() })
    expect(third).toEqual({ status: 429, body: { error: "limit" } })
    expect(fetch).toHaveBeenCalledTimes(2)
    expect((await call({ body: fresh(), address: "203.0.113.8" })).status).toBe(
      200
    )
  })

  it("says so when the model is busy, fails or returns nothing", async () => {
    ;(fetch as jest.Mock).mockResolvedValueOnce({ ok: false, status: 429 })
    expect((await call({ body: fresh() })).body.error).toBe("busy")
    ;(fetch as jest.Mock).mockResolvedValueOnce({ ok: false, status: 500 })
    expect(
      (await call({ body: fresh(), address: "203.0.113.9" })).body.error
    ).toBe("failed")
    ;(fetch as jest.Mock).mockResolvedValueOnce(answer("  "))
    expect(
      (await call({ body: fresh(), address: "203.0.113.10" })).status
    ).toBe(502)
  })

  it("reads an issue's records once for a run of questions", async () => {
    const body = fresh()
    await call({ body })
    await call({ body, address: "203.0.113.8" })
    expect(loadRecords).toHaveBeenCalledTimes(1)
  })
})
