import { z } from "zod"

/**
 * What the feedback form and its chat send, shared by the browser and the API
 * routes. The write-up's shape matches the chat service's
 * (chat-agent/src/feedbackIntake.ts).
 */

export const KINDS = ["bug", "idea", "other"] as const
export type Kind = (typeof KINDS)[number]

export const MAX_MESSAGE = 2000
/** Questions the chat asks before it writes up what it heard. */
export const MAX_QUESTIONS = 3
/** Times the person may say "not quite"; after that, only sending is left. */
export const MAX_CHANGES = 3

const optional = z.string().trim().max(700).default("")

export const BugDraft = z.object({
  kind: z.literal("bug"),
  title: z.string().trim().min(1).max(120),
  happened: z.string().trim().min(1).max(700),
  expected: optional,
  steps: z.array(z.string().trim().min(1).max(200)).max(8).default([])
})
export const IdeaDraft = z.object({
  kind: z.literal("idea"),
  title: z.string().trim().min(1).max(120),
  proposal: z.string().trim().min(1).max(700),
  helps: optional,
  why: optional
})
export const Draft = z.discriminatedUnion("kind", [BugDraft, IdeaDraft])
export type Draft = z.infer<typeof Draft>

export const Turn = z.object({
  role: z.enum(["user", "assistant"]),
  text: z.string().trim().min(1).max(MAX_MESSAGE)
})
export type Turn = z.infer<typeof Turn>

export const OpenIssue = z.object({
  number: z.number().int(),
  title: z.string()
})
export type OpenIssue = z.infer<typeof OpenIssue>

/** What the form records about where the person was, all of it shown to them. */
export const PageContext = z.object({
  path: z.string().max(500),
  title: z.string().max(300).default(""),
  screen: z.string().max(40).default(""),
  window: z.string().max(40).default(""),
  signedIn: z.boolean().default(false)
})
export type PageContext = z.infer<typeof PageContext>

export const Submission = z.object({
  kind: z.enum(KINDS),
  message: z.string().trim().min(3).max(MAX_MESSAGE),
  email: z.union([z.literal(""), z.string().trim().email().max(200)]),
  /** They'd like to see a sketch, if the team builds one. */
  wantsPreview: z.boolean().default(false),
  context: PageContext,
  /** The write-up they said was right, and the chat that led to it. */
  draft: Draft.optional(),
  transcript: z
    .array(Turn)
    .max(2 * (MAX_QUESTIONS + MAX_CHANGES) + 4)
    .default([]),
  /** A public issue they said is the same thing. */
  sameAs: z.number().int().positive().optional(),
  /** Hidden from people; only a script fills it in. */
  website: z.string().max(200).default("")
})
export type Submission = z.infer<typeof Submission>
export type SubmissionInput = z.input<typeof Submission>

export type SubmitReply =
  | { filed: true; number: number }
  /** Nowhere to file it on this copy of the site: what the team would get. */
  | { filed: false; ticket: { title: string; body: string; labels: string[] } }

export const ChatRequest = z.object({
  kind: z.enum(["bug", "idea"]),
  page: z.string().max(500).default(""),
  messages: z
    .array(Turn)
    .min(1)
    .max(2 * MAX_QUESTIONS + 1 + MAX_CHANGES),
  revise: Draft.optional()
})
export type ChatRequest = z.infer<typeof ChatRequest>

export type ChatReply =
  | { type: "ask"; text: string }
  | { type: "elsewhere" }
  | { type: "draft"; draft: Draft; similar: OpenIssue[] }

/** Query parameters that can carry a private link, sign-in code or address. */
const PRIVATE_PARAM = /token|code|key|secret|pass|mail|uid|session|redirect/i

/** The page's address without its host, and without anything private in it. */
export function pagePath(href: string): string {
  try {
    const url = new URL(href, "https://maple.invalid")
    for (const name of [...url.searchParams.keys()])
      if (PRIVATE_PARAM.test(name)) url.searchParams.delete(name)
    return (url.pathname + url.search).slice(0, 500)
  } catch {
    return ""
  }
}
