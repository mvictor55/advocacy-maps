import { readFileSync } from "fs"
import type { AddressInfo } from "net"
import { join } from "path"
import { PGlite } from "@electric-sql/pglite"
import { vector } from "@electric-sql/pglite-pgvector"
import { AIMessage } from "@langchain/core/messages"
import { fakeModel } from "@langchain/core/testing"
import { addUsage, monthTokens } from "../src/db"
import {
  FEEDBACK_USAGE_ID,
  FeedbackBudgetError,
  feedbackTurn
} from "../src/feedback"
import {
  DRAFT_SYSTEM,
  IntakeInput,
  MAX_QUESTIONS,
  readDraft,
  runIntake,
  type Turn
} from "../src/feedbackIntake"
import { createApp } from "../src/server"

const person = (text: string): Turn => ({ role: "user", text })
const chat = (text: string): Turn => ({ role: "assistant", text })
const input = (over: object = {}) =>
  IntakeInput.parse({
    kind: "bug",
    page: "/bills/194/H9001",
    messages: [person("The follow button does nothing")],
    ...over
  })
const json = (v: object) => JSON.stringify(v)
const WRITE_UP = {
  title: "Follow button does nothing on a bill",
  happened: "A visitor pressed Follow and nothing changed.",
  expected: "The bill is followed.",
  steps: ["Open a bill", "Press Follow"],
  similar: []
}

/** A model that gives these replies in order, and records what it was sent. */
function scripted(...replies: string[]) {
  const sent: { system: string; prompt: string }[] = []
  return {
    sent,
    call: async (system: string, prompt: string) => {
      sent.push({ system, prompt })
      return replies.shift() ?? ""
    }
  }
}

describe("one turn of the feedback chat", () => {
  it("asks a question when it needs one", async () => {
    const { call } = scripted(json({ question: "Were you signed in?" }))
    expect(await runIntake(input(), call)).toEqual({
      type: "ask",
      text: "Were you signed in?"
    })
  })

  it("writes it up at once when the first message says enough", async () => {
    const { call, sent } = scripted(json({ ready: true }), json(WRITE_UP))
    const reply = await runIntake(input(), call)
    expect(reply).toMatchObject({
      type: "draft",
      draft: { kind: "bug", title: WRITE_UP.title }
    })
    expect(sent[1].system).toBe(DRAFT_SYSTEM)
  })

  it("stops asking after the last question, whatever the model would do", async () => {
    const messages = [person("It broke")]
    for (let i = 0; i < MAX_QUESTIONS; i++)
      messages.push(chat(`Question ${i + 1}?`), person("Not sure"))
    const { call, sent } = scripted(json(WRITE_UP))
    expect((await runIntake(input({ messages }), call)).type).toBe("draft")
    expect(sent).toHaveLength(1)
  })

  it("says when a message is for the Legislature rather than the website", async () => {
    const { call } = scripted(json({ elsewhere: true }))
    expect(await runIntake(input(), call)).toEqual({ type: "elsewhere" })
  })

  it("redoes the write-up, without more questions, when it wasn't right", async () => {
    const { call, sent } = scripted(json({ ...WRITE_UP, title: "New title" }))
    const reply = await runIntake(
      input({
        messages: [person("It broke"), person("It was on my phone")],
        revise: { kind: "bug", ...WRITE_UP }
      }),
      call
    )
    expect(reply).toMatchObject({ draft: { title: "New title" } })
    expect(sent[0].prompt).toContain("wasn't quite right")
  })

  it("fails rather than show a write-up it can't read", async () => {
    const { call } = scripted(json({ ready: true }), "Sorry, I can't.")
    await expect(runIntake(input(), call)).rejects.toThrow("could not be read")
  })
})

describe("reading the write-up", () => {
  const openIssues = [
    { number: 12, title: "Follow button broken" },
    { number: 30, title: "Dark mode" }
  ]

  it("only points to issues that were in the list", () => {
    const reply = readDraft(json({ ...WRITE_UP, similar: [12, 999, "12"] }), {
      kind: "bug",
      openIssues
    })
    expect(reply).toMatchObject({ similar: [12] })
  })

  it("takes out an email or phone number the model kept", () => {
    const reply = readDraft(
      json({
        title: "Contact form for pat@example.com",
        proposal: "Call 617-555-0123 or (617) 555-0123 about H.4746 of 2026",
        helps: "",
        why: ""
      }),
      { kind: "idea", openIssues: [] }
    )
    expect(reply).toMatchObject({
      draft: {
        title: "Contact form for [email removed]",
        proposal: "Call [phone removed] or [phone removed] about H.4746 of 2026"
      }
    })
  })

  it("keeps the kind the person chose, not one the model names", () => {
    expect(
      readDraft(json({ ...WRITE_UP, kind: "idea" }), {
        kind: "bug",
        openIssues: []
      })
    ).toMatchObject({ draft: { kind: "bug" } })
  })

  it("accepts a write-up in a code fence, and leaves out what wasn't said", () => {
    expect(
      readDraft(
        "```json\n" +
          json({ title: "Bigger text", proposal: "Make the text bigger" }) +
          "\n```",
        { kind: "idea", openIssues: [] }
      )
    ).toMatchObject({ draft: { helps: "", why: "" } })
  })
})

describe("the service", () => {
  let pg: PGlite
  beforeAll(async () => {
    pg = new PGlite({ extensions: { vector } })
    await pg.exec(
      readFileSync(join(__dirname, "../sql/001_schema.sql"), "utf8")
    )
  }, 60_000)
  afterAll(() => pg.close())
  beforeEach(() => pg.exec("delete from usage"))

  const deps = (model: ReturnType<typeof fakeModel>, monthlyBudget = 1000) => ({
    db: pg,
    model,
    monthlyBudget,
    globalMonthlyBudget: 1e9
  })
  const says = (content: string, total_tokens = 100) =>
    new AIMessage({
      content,
      usage_metadata: {
        input_tokens: total_tokens - 10,
        output_tokens: 10,
        total_tokens
      }
    })

  it("counts its tokens, and stops at its own budget", async () => {
    const model = fakeModel()
      .respond(says(json({ ready: true })))
      .respond(says(json(WRITE_UP), 900))
    expect((await feedbackTurn(deps(model), input())).type).toBe("draft")
    expect(await monthTokens(pg, FEEDBACK_USAGE_ID)).toBe(1000)
    await expect(feedbackTurn(deps(model), input())).rejects.toThrow(
      FeedbackBudgetError
    )
  })

  it("stops when the whole chat's budget is used up", async () => {
    await addUsage(pg, "someone", 5000)
    await expect(
      feedbackTurn({ ...deps(fakeModel()), globalMonthlyBudget: 5000 }, input())
    ).rejects.toThrow(FeedbackBudgetError)
  })

  it("is served behind the token, and says when it is out of budget", async () => {
    const TOKEN = "t".repeat(40)
    const feedback = jest
      .fn()
      .mockResolvedValueOnce({ type: "ask", text: "Which bill?" })
      .mockRejectedValueOnce(new FeedbackBudgetError())
    const server = createApp({
      db: pg,
      graph: {} as never,
      token: TOKEN,
      feedback
    }).listen(0, "127.0.0.1")
    await new Promise(r => server.once("listening", r))
    const url = `http://127.0.0.1:${
      (server.address() as AddressInfo).port
    }/feedback`
    const post = (body: object, token = TOKEN) =>
      fetch(url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
          "x-ask-maple-user": "site-feedback"
        },
        body: JSON.stringify(body)
      })
    const body = { kind: "bug", messages: [person("It broke")] }
    expect((await post(body, "x".repeat(40))).status).toBe(401)
    expect((await post({ ...body, messages: [chat("Hi")] })).status).toBe(400)
    const asked = await post(body)
    expect(await asked.json()).toEqual({ type: "ask", text: "Which bill?" })
    const out = await post(body)
    expect(out.status).toBe(429)
    expect(await out.json()).toEqual({ code: "FEEDBACK_BUDGET" })
    server.closeAllConnections()
    await new Promise(r => server.close(r))
  })
})
