import { createHash } from "crypto"
import type { NextApiRequest } from "next"

/**
 * Who may use the feedback routes, and how often in a day.
 *
 * The counts are in this server's memory. They start over when the host
 * restarts the function and each running copy keeps its own, so they slow a
 * burst down rather than cap a day. The chat's real ceiling is the chat
 * service's monthly budget (chat-agent/src/feedback.ts), and the form's worst
 * case is a cluttered private inbox.
 */
const counts = new Map<string, number>()

const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(
    new Date()
  )

const addressOf = (req: NextApiRequest) =>
  String(req.headers["x-forwarded-for"] ?? "")
    .split(",")[0]
    .trim() ||
  req.socket?.remoteAddress ||
  "unknown"

/** A visitor, known only by today's fingerprint of their network address: the
 * address isn't kept, and the fingerprint changes each day. */
const visitorOf = (req: NextApiRequest) =>
  createHash("sha256")
    .update(`${today()}|${addressOf(req)}`)
    .digest("hex")
    .slice(0, 32)

export type Limit = { name: string; perVisitor: number; total: number }

const used = (key: string) => counts.get(key) ?? 0

/** Counts one use against the visitor and the day. False, counting nothing,
 * where either is used up. */
export function take(req: NextApiRequest, limit: Limit): boolean {
  const day = `${today()}/`
  // Yesterday's counts go the first time anyone writes today.
  for (const k of counts.keys()) if (!k.startsWith(day)) counts.delete(k)
  const mine = `${day}${limit.name}/${visitorOf(req)}`
  const all = `${day}${limit.name}/_total`
  if (used(mine) >= limit.perVisitor || used(all) >= limit.total) return false
  counts.set(mine, used(mine) + 1)
  counts.set(all, used(all) + 1)
  return true
}

/** The request comes from this site's own pages, not another site's script. */
export function sameSite(req: NextApiRequest): boolean {
  try {
    return new URL(String(req.headers.origin)).host === req.headers.host
  } catch {
    return false
  }
}

/** For tests. */
export const resetCounts = () => counts.clear()
