import type { NextApiRequest, NextApiResponse } from "next"
import { flags } from "components/featureFlags"
import { openIssues } from "components/feedback/server/github"
import { sameSite, take } from "components/feedback/server/guard"
import {
  intakeReady,
  intakeTurn,
  IntakeUnavailable
} from "components/feedback/server/intake"
import { ChatReply, ChatRequest } from "components/feedback/types"

export const config = {
  api: { bodyParser: { sizeLimit: "64kb" } },
  maxDuration: 60
}

const CHATS = { name: "chat", perVisitor: 5, total: 40 }
/** Every turn counts here too, since the browser says which turn it is on. */
const TURNS = { name: "turn", perVisitor: 35, total: 280 }

/**
 * GET: whether the chat is on here. POST a ChatRequest: the chat's next
 * question, or its write-up. The conversation comes with each request and none
 * of it is kept.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ChatReply | { on: boolean } | { error: string }>
) {
  res.setHeader("Cache-Control", "no-store")
  if (!flags().siteFeedback || !flags().feedbackChat)
    return res.status(404).end()
  if (req.method === "GET") return res.json({ on: intakeReady() })
  if (req.method !== "POST") return res.status(405).json({ error: "method" })
  if (!intakeReady()) return res.status(503).json({ error: "off" })
  if (!sameSite(req)) return res.status(403).json({ error: "origin" })
  const parsed = ChatRequest.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: "form" })
  if (
    (parsed.data.messages.length === 1 && !take(req, CHATS)) ||
    !take(req, TURNS)
  )
    return res.status(429).json({ error: "limit" })
  try {
    return res.json(await intakeTurn(parsed.data, await openIssues()))
  } catch (err) {
    console.error(err)
    const budget = err instanceof IntakeUnavailable && err.reason === "budget"
    return res
      .status(budget ? 429 : 502)
      .json({ error: budget ? "limit" : "failed" })
  }
}
