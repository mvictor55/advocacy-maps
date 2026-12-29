import { NextApiRequest, NextApiResponse } from "next"
import { z } from "zod"
import { agent, agentConnected, signedInUid } from "components/chat/server"
import { flags } from "components/featureFlags"

const Input = z.object({
  billId: z.string().regex(/^[A-Z]{1,2}\d{1,5}$/),
  court: z.number().int().min(180).max(300)
})

// A new brief takes up to a minute or so to write; a cached one returns at once.
export const config = { maxDuration: 120 }

/**
 * POST {billId, court}: the research brief on a bill, for a signed-in user. The chat agent builds
 * and caches it; this route only checks the flag and the sign-in and passes the uid along.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (!flags().legislatorBrief) return res.status(404).end()
  const uid = await signedInUid(req)
  if (!uid) return res.status(401).end()
  if (req.method !== "POST") return res.status(405).end()

  const input = Input.safeParse(req.body)
  if (!input.success) return res.status(400).end()

  if (!agentConnected()) return res.status(503).json({ code: "NOT_CONNECTED" })

  const upstream = await agent("/briefs", uid, {
    method: "POST",
    body: JSON.stringify(input.data)
  }).catch(() => null)
  if (!upstream) return res.status(502).end()
  if (upstream.status === 404 || upstream.status === 429 || upstream.ok)
    return res
      .status(upstream.status)
      .json(await upstream.json().catch(() => ({})))
  return res.status(502).end()
}
