import type { NextApiRequest, NextApiResponse } from "next"
import { flags } from "components/featureFlags"
import { fileTicket, inbox } from "components/feedback/server/github"
import { sameSite, take } from "components/feedback/server/guard"
import { buildTicket } from "components/feedback/server/ticket"
import { Submission, SubmitReply } from "components/feedback/types"

export const config = { api: { bodyParser: { sizeLimit: "64kb" } } }

const LIMIT = { name: "send", perVisitor: 20, total: 500 }

/** A preview or a developer's machine, where showing the ticket is more use
 * than an error. */
const isTrial = () =>
  process.env.NODE_ENV !== "production" || process.env.VERCEL_ENV === "preview"

/**
 * POST a Submission: files it as a ticket in the team's private inbox on
 * GitHub (components/feedback/server/github.ts has the settings). Nothing is
 * kept here, so when it can't be filed the answer is an error, and the form
 * keeps the person's words and offers to email them instead.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<SubmitReply | { error: string }>
) {
  res.setHeader("Cache-Control", "no-store")
  if (!flags().siteFeedback) return res.status(404).end()
  if (req.method !== "POST") return res.status(405).json({ error: "method" })
  if (!sameSite(req)) return res.status(403).json({ error: "origin" })
  const parsed = Submission.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: "form" })
  // The hidden field is filled in: a script. It is told all went well.
  if (parsed.data.website) return res.json({ filed: true, number: 0 })
  if (!take(req, LIMIT)) return res.status(429).json({ error: "limit" })

  const ticket = buildTicket(parsed.data, {
    browser: String(req.headers["user-agent"] ?? "").slice(0, 300),
    site: String(req.headers.host ?? "")
  })
  if (!inbox())
    return isTrial()
      ? res.json({ filed: false, ticket })
      : res.status(503).json({ error: "inbox" })
  try {
    return res.json({ filed: true, number: await fileTicket(ticket) })
  } catch (err) {
    console.error(err)
    return res.status(502).json({ error: "inbox" })
  }
}
