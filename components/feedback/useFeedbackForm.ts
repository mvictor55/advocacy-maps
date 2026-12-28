import { useCallback, useState } from "react"
import {
  ChatReply,
  ChatRequest,
  Draft,
  Kind,
  MAX_CHANGES,
  OpenIssue,
  PageContext,
  SubmissionInput,
  SubmitReply,
  Turn
} from "./types"

export type Step = "write" | "chat" | "review" | "sent"
export type Problem = "missing" | "email" | "failed" | "limit"

type Form = {
  step: Step
  kind: Kind | null
  message: string
  email: string
  wantsPreview: boolean
  /** The hidden field that only a script fills in. */
  website: string
  turns: Turn[]
  /** The chat has said the message seems meant for the Legislature. */
  elsewhere: boolean
  /** Why the chat stopped, if it did. */
  chatProblem: "failed" | "limit" | null
  draft: Draft | null
  similar: OpenIssue[]
  sameAs: number | null
  changes: number
  busy: boolean
  problem: Problem | null
  reply: SubmitReply | null
}

const EMPTY: Form = {
  step: "write",
  kind: null,
  message: "",
  email: "",
  wantsPreview: false,
  website: "",
  turns: [],
  elsewhere: false,
  chatProblem: null,
  draft: null,
  similar: [],
  sameAs: null,
  changes: 0,
  busy: false,
  problem: null,
  reply: null
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const post = (url: string, body: object) =>
  fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  })

/**
 * Everything the feedback form knows and does. Held above the dialog, so
 * closing it by accident and opening it again loses nothing.
 */
export function useFeedbackForm() {
  const [form, setForm] = useState<Form>(EMPTY)
  const set = useCallback(
    (change: Partial<Form>) => setForm(f => ({ ...f, ...change })),
    []
  )
  const reset = useCallback(() => setForm(EMPTY), [])

  const check = (): Problem | null =>
    form.message.trim().length < 3
      ? "missing"
      : form.email.trim() && !EMAIL.test(form.email.trim())
      ? "email"
      : null

  /** Asks the chat for its next question or its write-up. */
  async function ask(turns: Turn[], page: string, revise?: Draft) {
    if (form.kind !== "bug" && form.kind !== "idea") return
    set({ turns, busy: true, problem: null, chatProblem: null })
    const request: ChatRequest = { kind: form.kind, page, messages: turns }
    if (revise) request.revise = revise
    try {
      const r = await post("/api/feedback/chat", request)
      if (!r.ok)
        return set({
          busy: false,
          chatProblem: r.status === 429 ? "limit" : "failed"
        })
      const reply: ChatReply = await r.json()
      if (reply.type === "ask")
        set({
          busy: false,
          turns: [...turns, { role: "assistant", text: reply.text }]
        })
      else if (reply.type === "elsewhere") set({ busy: false, elsewhere: true })
      else
        set({
          busy: false,
          step: "review",
          draft: reply.draft,
          similar: reply.similar,
          sameAs: null
        })
    } catch {
      set({ busy: false, chatProblem: "failed" })
    }
  }

  function startChat(page: string) {
    const problem = check()
    if (problem) return set({ problem })
    const first: Turn = { role: "user", text: form.message.trim() }
    set({ step: "chat", elsewhere: false, draft: null, changes: 0 })
    return ask([first], page)
  }

  const answer = (text: string, page: string) =>
    ask([...form.turns, { role: "user", text: text.trim() }], page)

  function change(text: string, page: string) {
    if (!form.draft || form.changes >= MAX_CHANGES) return
    set({ changes: form.changes + 1 })
    return ask(
      [...form.turns, { role: "user", text: text.trim() }],
      page,
      form.draft
    )
  }

  /** Files it: the write-up when the person said it was right, otherwise
   * their own words. */
  async function send(context: PageContext, withDraft: boolean) {
    const problem = check()
    if (problem) return set({ problem })
    set({ busy: true, problem: null })
    const email = form.email.trim()
    const submission: SubmissionInput = {
      kind: form.kind ?? "other",
      message: form.message.trim(),
      email,
      wantsPreview: Boolean(email) && form.wantsPreview,
      website: form.website,
      context,
      transcript: form.turns,
      ...(withDraft && form.draft ? { draft: form.draft } : {}),
      ...(withDraft && form.sameAs ? { sameAs: form.sameAs } : {})
    }
    try {
      const r = await post("/api/feedback", submission)
      if (!r.ok)
        return set({
          busy: false,
          problem: r.status === 429 ? "limit" : "failed"
        })
      set({ busy: false, step: "sent", reply: await r.json() })
    } catch {
      set({ busy: false, problem: "failed" })
    }
  }

  return { form, set, reset, startChat, answer, change, send }
}

export type FeedbackForm = ReturnType<typeof useFeedbackForm>
