import type { NextApiRequest, NextApiResponse } from "next"
import { z } from "zod"
import { flags } from "components/featureFlags"
import {
  buildMessages,
  DEFAULT_IDENTITY,
  IssueRecords,
  loadRecords
} from "components/issues/ask/context"
import {
  limitsFromEnv,
  remaining,
  take,
  visitorOf
} from "components/issues/ask/limits"

/**
 * The issue page's Ask helper (a demo).
 *
 *   GET  /api/issues/ask   is the helper on, and how many questions this
 *                          visitor has left today
 *   POST /api/issues/ask   {court, id, question, history} -> {text, remaining}
 *
 * Settings, in the host's environment variables:
 *   ASSEMBLYAI_API_KEY     the model is reached through AssemblyAI's LLM
 *                          Gateway. With no key the helper is off and the
 *                          page doesn't show it.
 *   ASK_MODEL              optional, default claude-opus-5-5
 *   ASK_MODEL_IDENTITY     optional, what the model says it is if asked. Set
 *                          it whenever ASK_MODEL is not a Claude model.
 *   ASK_GATEWAY_URL        optional, any OpenAI-compatible chat endpoint
 *   ASK_DAILY_PER_VISITOR  optional, default 5
 *   ASK_DAILY_TOTAL        optional, default 100
 *
 * Questions and answers are not stored. See components/issues/ask/limits.ts
 * for what the daily limits do and don't do.
 */

// The model can take most of a minute on a long page.
export const config = { maxDuration: 60 }

const GATEWAY =
  process.env.ASK_GATEWAY_URL ||
  "https://llm-gateway.assemblyai.com/v1/chat/completions"
const MODEL = process.env.ASK_MODEL || "claude-opus-5-5"
const MODEL_TIMEOUT_MS = 50_000
const MAX_TOKENS = 900

const Body = z.object({
  court: z.number().int(),
  id: z.string().min(1).max(100),
  question: z.string().trim().min(3).max(600),
  history: z
    .array(z.object({ q: z.string().max(600), a: z.string().max(4000) }))
    .max(3)
    .default([])
})

/** An issue's records, kept for five minutes so a run of questions reads
 * the bills once. */
const cache = new Map<string, { at: number; records: IssueRecords | null }>()
async function recordsFor(court: number, id: string) {
  const key = `${court}/${id}`
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < 5 * 60_000) return hit.records
  const records = await loadRecords(court, id)
  cache.set(key, { at: Date.now(), records })
  return records
}

async function callModel(messages: unknown[], apiKey: string) {
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), MODEL_TIMEOUT_MS)
  try {
    const r = await fetch(GATEWAY, {
      method: "POST",
      signal: abort.signal,
      headers: { authorization: apiKey, "content-type": "application/json" },
      body: JSON.stringify({ model: MODEL, max_tokens: MAX_TOKENS, messages })
    })
    if (r.status === 429) return { error: "busy" as const }
    if (!r.ok) return { error: "failed" as const }
    const out = await r.json()
    const content = out.choices?.[0]?.message?.content
    const text =
      typeof content === "string"
        ? content
        : Array.isArray(content)
        ? content.map((p: { text?: string }) => p.text ?? "").join("")
        : ""
    // The page shows plain text. A model that marks emphasis anyway would
    // show its asterisks, so they are taken out.
    const plain = text.replace(/\*\*(.+?)\*\*/g, "$1").trim()
    return plain ? { text: plain } : { error: "failed" as const }
  } catch (e) {
    return {
      error:
        (e as Error).name === "AbortError"
          ? ("slow" as const)
          : ("failed" as const)
    }
  } finally {
    clearTimeout(timer)
  }
}

const addressOf = (req: NextApiRequest) =>
  String(req.headers["x-forwarded-for"] ?? "")
    .split(",")[0]
    .trim() ||
  req.socket?.remoteAddress ||
  "unknown"

/** Questions must come from the site's own pages, not another site's
 * script. */
function sameSite(req: NextApiRequest) {
  try {
    return new URL(String(req.headers.origin)).host === req.headers.host
  } catch {
    return false
  }
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  res.setHeader("Cache-Control", "no-store")
  if (!flags().issuePages) return res.status(404).end()

  const apiKey = process.env.ASSEMBLYAI_API_KEY
  const limits = limitsFromEnv()
  const visitor = visitorOf(addressOf(req))

  if (req.method === "GET")
    return res.json(
      apiKey
        ? { on: true, remaining: remaining(visitor, limits) }
        : { on: false }
    )
  if (req.method !== "POST") return res.status(405).json({ error: "method" })
  if (!apiKey) return res.status(503).json({ error: "off" })
  if (!sameSite(req)) return res.status(403).json({ error: "origin" })

  const body = Body.safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: "question" })
  const { court, id, question, history } = body.data

  const records = await recordsFor(court, id)
  if (!records) return res.status(404).json({ error: "issue" })

  // Counted before the model is called, so a burst can't run past the limits.
  if (!take(visitor, limits)) return res.status(429).json({ error: "limit" })

  const out = await callModel(
    buildMessages(
      records,
      question,
      history.filter(h => h.q && h.a),
      process.env.ASK_MODEL_IDENTITY || DEFAULT_IDENTITY
    ),
    apiKey
  )
  const left = remaining(visitor, limits)
  if ("error" in out)
    return res
      .status(out.error === "busy" ? 429 : 502)
      .json({ error: out.error, remaining: left })
  return res.json({ text: out.text, remaining: left })
}
