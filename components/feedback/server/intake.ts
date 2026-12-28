import { IntakeInput, runIntake } from "../../../chat-agent/src/feedbackIntake"
import type { ChatReply, ChatRequest, Draft, OpenIssue } from "../types"

/**
 * DEMO ONLY, not for merge. The chat service has no /feedback route until this
 * is merged, so here the same questions and rules (chat-agent/src/feedbackIntake.ts)
 * run against AssemblyAI's LLM Gateway with this preview project's own key.
 */
const GATEWAY = "https://llm-gateway.assemblyai.com/v1/chat/completions"
const MODEL = process.env.ASK_MODEL || "claude-opus-5-5"
export const intakeReady = () => Boolean(process.env.ASSEMBLYAI_API_KEY)

async function gateway(system: string, prompt: string): Promise<string> {
  const r = await fetch(GATEWAY, {
    method: "POST",
    signal: AbortSignal.timeout(25_000),
    headers: {
      authorization: process.env.ASSEMBLYAI_API_KEY ?? "",
      "content-type": "application/json"
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 900,
      messages: [
        { role: "system", content: system },
        { role: "user", content: prompt }
      ]
    })
  })
  if (!r.ok) throw new Error(`gateway ${r.status}`)
  const content = (await r.json()).choices?.[0]?.message?.content
  return typeof content === "string"
    ? content
    : Array.isArray(content)
    ? content.map((p: { text?: string }) => p.text ?? "").join("")
    : ""
}

type ServiceReply =
  | { type: "ask"; text: string }
  | { type: "elsewhere" }
  | { type: "draft"; draft: Draft; similar: number[] }

export class IntakeUnavailable extends Error {
  constructor(readonly reason: "budget" | "failed") {
    super(`the feedback chat is unavailable: ${reason}`)
  }
}

export async function intakeTurn(
  input: ChatRequest,
  issues: OpenIssue[]
): Promise<ChatReply> {
  try {
    const parsed = IntakeInput.parse({ ...input, openIssues: issues })
    return withTitles(await runIntake(parsed, gateway), issues)
  } catch (err) {
    console.error(err)
    throw new IntakeUnavailable("failed")
  }
}

/** The similar issues' numbers, with the titles from the list they came from. */
export const withTitles = (
  reply: ServiceReply,
  issues: OpenIssue[]
): ChatReply =>
  reply.type === "draft"
    ? {
        ...reply,
        similar: issues.filter(i => reply.similar.includes(i.number))
      }
    : reply
