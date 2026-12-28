import { agent } from "components/chat/server"
import type { ChatReply, ChatRequest, Draft, OpenIssue } from "../types"

/** The id the chat service sees for every visitor: it is told nothing about who
 * is writing, and counts them all against the feedback chat's own budget. */
const SHARED_ID = "site-feedback"

/** Whether this copy of the site has a chat service to ask. */
export const intakeReady = () => Boolean(process.env.AGENT_SERVICE_TOKEN)

type ServiceReply =
  | { type: "ask"; text: string }
  | { type: "elsewhere" }
  | { type: "draft"; draft: Draft; similar: number[] }

export class IntakeUnavailable extends Error {
  constructor(readonly reason: "budget" | "failed") {
    super(`the feedback chat is unavailable: ${reason}`)
  }
}

/** One turn of the chat, answered by the chat service (chat-agent/src/feedback.ts). */
export async function intakeTurn(
  input: ChatRequest,
  issues: OpenIssue[]
): Promise<ChatReply> {
  const r = await agent("/feedback", SHARED_ID, {
    method: "POST",
    body: JSON.stringify({ ...input, openIssues: issues }),
    signal: AbortSignal.timeout(45_000)
  }).catch(() => null)
  if (r?.status === 429) throw new IntakeUnavailable("budget")
  if (!r?.ok) throw new IntakeUnavailable("failed")
  return withTitles(await r.json(), issues)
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
