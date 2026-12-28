/** @jest-environment node */
import type { NextApiRequest, NextApiResponse } from "next"
import chat from "../../pages/api/feedback/chat"
import send from "../../pages/api/feedback/index"
import { forget } from "./server/github"
import { resetCounts } from "./server/guard"

const mockFlags = { siteFeedback: true, feedbackChat: true }
jest.mock("../featureFlags", () => ({ flags: () => mockFlags }))
jest.mock("components/featureFlags", () => ({ flags: () => mockFlags }))
jest.mock("components/server-api/init-firebase-admin", () => ({ auth: {} }))

type Handler = (req: NextApiRequest, res: NextApiResponse) => unknown
async function call(handler: Handler, body: unknown, over: object = {}) {
  const out: { status: number; body: any } = { status: 200, body: undefined }
  const res: any = {
    setHeader: () => res,
    status: (code: number) => ((out.status = code), res),
    json: (value: unknown) => ((out.body = value), res),
    end: () => res
  }
  const { address = "203.0.113.7", headers, ...rest } = over as any
  await handler(
    {
      method: "POST",
      headers: {
        host: "maple.test",
        origin: "https://maple.test",
        "user-agent": "Test Browser",
        "x-forwarded-for": address,
        ...headers
      },
      body,
      ...rest
    } as NextApiRequest,
    res
  )
  return out
}

const BUG = {
  kind: "bug",
  message: "The follow button does nothing",
  email: "",
  context: { path: "/bills" }
}

/** A stand-in for GitHub and the chat service, by address. */
const replies: Record<string, { status?: number; body: unknown }> = {}
const fetched = () => (fetch as jest.Mock).mock.calls.map(c => String(c[0]))
const env = { ...process.env }
beforeEach(() => {
  resetCounts()
  forget()
  Object.assign(mockFlags, { siteFeedback: true, feedbackChat: true })
  for (const k of Object.keys(replies)) delete replies[k]
  Object.assign(process.env, {
    FEEDBACK_GITHUB_REPO: "team/inbox",
    FEEDBACK_GITHUB_TOKEN: "gh-token",
    AGENT_SERVICE_TOKEN: "service-token",
    CHAT_AGENT_URL: "http://agent.test"
  })
  replies["https://api.github.com/repos/team/inbox"] = {
    body: { private: true }
  }
  replies["https://api.github.com/repos/team/inbox/issues"] = {
    status: 201,
    body: { number: 42 }
  }
  global.fetch = jest.fn(async (url: string) => {
    const hit = replies[url] ?? replies[url.split("?")[0]]
    const status = hit ? hit.status ?? 200 : 404
    return { ok: status < 400, status, json: async () => hit?.body }
  }) as any
  jest.spyOn(console, "error").mockImplementation(() => {})
})
afterEach(() => {
  process.env = { ...env }
  jest.restoreAllMocks()
})

describe("sending feedback", () => {
  it("files it in the inbox and gives its number", async () => {
    expect(await call(send, BUG)).toEqual({
      status: 200,
      body: { filed: true, number: 42 }
    })
    const [, init] = (fetch as jest.Mock).mock.calls[1]
    expect(init.headers.authorization).toBe("Bearer gh-token")
    expect(JSON.parse(init.body)).toMatchObject({
      title: "[Bug] The follow button does nothing",
      labels: ["bug"]
    })
  })

  it("won't file people's words in a public repository", async () => {
    replies["https://api.github.com/repos/team/inbox"].body = { private: false }
    expect((await call(send, BUG)).status).toBe(502)
    expect(fetched()).not.toContain(
      "https://api.github.com/repos/team/inbox/issues"
    )
  })

  it("shows the ticket where there's no inbox, except on the real site", async () => {
    delete process.env.FEEDBACK_GITHUB_TOKEN
    expect((await call(send, BUG)).body).toMatchObject({ filed: false })
    Object.assign(process.env, { NODE_ENV: "production" })
    expect((await call(send, BUG)).status).toBe(503)
    expect(fetch).not.toHaveBeenCalled()
  })

  it("drops what a script sends, without saying so", async () => {
    const out = await call(send, { ...BUG, website: "https://spam.test" })
    expect(out.body.filed).toBe(true)
    expect(fetch).not.toHaveBeenCalled()
  })

  it("turns away other sites, bad forms and a visitor past the limit", async () => {
    const origin = { headers: { origin: "https://elsewhere.test" } }
    expect((await call(send, BUG, origin)).status).toBe(403)
    expect((await call(send, { ...BUG, email: "nope" })).status).toBe(400)
    for (let i = 0; i < 20; i++) await call(send, BUG)
    expect((await call(send, BUG)).status).toBe(429)
    expect((await call(send, BUG, { address: "203.0.113.8" })).status).toBe(200)
  })

  it("is not found with the flag off", async () => {
    mockFlags.siteFeedback = false
    expect((await call(send, BUG)).status).toBe(404)
  })
})

describe("the chat", () => {
  const ASK = {
    kind: "bug",
    page: "/bills",
    messages: [{ role: "user", text: "The follow button does nothing" }]
  }
  const issues =
    "https://api.github.com/repos/codeforboston/maple/issues?state=open&per_page=100&page=1"
  beforeEach(() => {
    replies[issues] = {
      body: [
        { number: 12, title: "Follow button broken" },
        { number: 13, title: "A pull request", pull_request: {} }
      ]
    }
  })

  it("passes the conversation and the open issues to the chat service", async () => {
    replies["http://agent.test/feedback"] = {
      body: { type: "ask", text: "Were you signed in?" }
    }
    expect((await call(chat, ASK)).body).toEqual({
      type: "ask",
      text: "Were you signed in?"
    })
    const [, init] = (fetch as jest.Mock).mock.calls.at(-1)!
    expect(JSON.parse(init.body).openIssues).toEqual([
      { number: 12, title: "Follow button broken" }
    ])
    expect(init.headers["x-ask-maple-user"]).toBe("site-feedback")
  })

  it("names the similar issues from GitHub's list, not from the model", async () => {
    replies["http://agent.test/feedback"] = {
      body: { type: "draft", draft: {}, similar: [12, 99] }
    }
    expect((await call(chat, ASK)).body.similar).toEqual([
      { number: 12, title: "Follow button broken" }
    ])
  })

  it("works without the list when GitHub can't be reached", async () => {
    delete replies[issues]
    replies["http://agent.test/feedback"] = {
      body: { type: "ask", text: "Which bill?" }
    }
    expect((await call(chat, ASK)).status).toBe(200)
  })

  it("says when it is off, out of budget or broken", async () => {
    replies["http://agent.test/feedback"] = { status: 429, body: {} }
    expect((await call(chat, ASK)).body).toEqual({ error: "limit" })
    replies["http://agent.test/feedback"] = { status: 500, body: {} }
    expect((await call(chat, ASK)).body).toEqual({ error: "failed" })
    delete process.env.AGENT_SERVICE_TOKEN
    expect((await call(chat, null, { method: "GET" })).body).toEqual({
      on: false
    })
    expect((await call(chat, ASK)).status).toBe(503)
  })

  it("gives a visitor five chats a day, and everyone forty", async () => {
    replies["http://agent.test/feedback"] = {
      body: { type: "ask", text: "Which bill?" }
    }
    for (let i = 0; i < 5; i++) expect((await call(chat, ASK)).status).toBe(200)
    expect((await call(chat, ASK)).status).toBe(429)
    for (let i = 0; i < 35; i++)
      await call(chat, ASK, { address: `198.51.100.${i}` })
    expect((await call(chat, ASK, { address: "192.0.2.1" })).status).toBe(429)
  })
})
