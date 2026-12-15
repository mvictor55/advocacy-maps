import { createHash } from "crypto"

/**
 * How many questions a visitor, and everyone together, may ask in a day.
 *
 * The counts are kept in this server's memory. That is enough for a demo:
 * they start over whenever the host restarts the function, and each running
 * copy of it keeps its own, so they slow a burst down and do not cap a day's
 * cost. A public version needs the counts in storage every copy shares.
 */
const counts = new Map<string, number>()

const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(
    new Date()
  )

/** A visitor, known only by today's fingerprint of their network address:
 * the address isn't kept, and the fingerprint changes each day. */
export const visitorOf = (address: string) =>
  createHash("sha256")
    .update(`${today()}|${address}`)
    .digest("hex")
    .slice(0, 32)

export type Limits = { perVisitor: number; total: number }

export const limitsFromEnv = (): Limits => ({
  perVisitor: Number(process.env.ASK_DAILY_PER_VISITOR || 5),
  total: Number(process.env.ASK_DAILY_TOTAL || 100)
})

const key = (who: string) => `${today()}/${who}`

/** Yesterday's counts are dropped the first time anyone asks today. */
function sweep() {
  const prefix = `${today()}/`
  for (const k of counts.keys()) if (!k.startsWith(prefix)) counts.delete(k)
}

/** How many questions the visitor has left today. */
export function remaining(visitor: string, limits: Limits) {
  if ((counts.get(key("_total")) ?? 0) >= limits.total) return 0
  return Math.max(0, limits.perVisitor - (counts.get(key(visitor)) ?? 0))
}

/** Counts a question against the visitor and the day, if both have room.
 * False where either is used up, and nothing is counted. */
export function take(visitor: string, limits: Limits) {
  sweep()
  if (remaining(visitor, limits) === 0) return false
  for (const who of [visitor, "_total"])
    counts.set(key(who), (counts.get(key(who)) ?? 0) + 1)
  return true
}

/** For tests. */
export const resetCounts = () => counts.clear()
