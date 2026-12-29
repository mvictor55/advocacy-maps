import { useTranslation } from "next-i18next"
import { useRouter } from "next/router"
import { useCallback, useEffect, useState } from "react"
import { AskMapleProvider } from "./AskMapleProvider"
import { chatFetch } from "./chatFetch"
import { ChatShell, dayLabel } from "./ChatShell"
import { ChatThread, setPendingQuestion } from "./ChatThread"
import type { RailThread } from "./ConversationRail"

/**
 * Ask MAPLE, for signed-in users: /chat/new and /chat/[threadId], and the same chat inside My
 * office (components/myOffice), whose own addresses it then keeps to.
 */
export function ChatPage({
  threadId,
  base = "/chat",
  draft
}: {
  /** "new" for a new conversation. */
  threadId: string
  /** The address its conversations are under. */
  base?: string
  /** What a new question starts with, for the reader to finish. */
  draft?: string
}) {
  const { t } = useTranslation("chat")
  const router = useRouter()
  const [threads, setThreads] = useState<RailThread[]>([])
  const [railStatus, setRailStatus] = useState<"loading" | "error" | "ready">(
    "loading"
  )

  // This copy of the site has no chat service to ask.
  const [unavailable, setUnavailable] = useState(false)

  const loadRail = useCallback(async () => {
    const res = await chatFetch("/api/chat/threads").catch(() => null)
    setUnavailable(res?.status === 503)
    if (!res?.ok) return setRailStatus("error")
    const rows: { id: string; title: string; updatedAt: string }[] =
      await res.json()
    setThreads(
      rows.map(r => ({
        id: r.id,
        title: r.title,
        updatedLabel: dayLabel(r.updatedAt, t("rail.today"))
      }))
    )
    setRailStatus("ready")
  }, [t])

  useEffect(() => {
    void loadRail()
  }, [loadRail])

  // The first question creates the thread (owner + title), then the URL becomes /chat/[id].
  const startThread = async (question: string) => {
    const res = await chatFetch("/api/chat/threads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: question })
    })
    if (!res.ok) throw new Error(`thread create failed: ${res.status}`)
    const { id } = await res.json()
    setPendingQuestion(question)
    await router.replace(`${base}/${id}`)
  }

  // Deleting the open conversation leaves for a new one.
  const deleteThread = async (id: string) => {
    const res = await chatFetch(`/api/chat/threads/${id}`, { method: "DELETE" })
    if (!res.ok && res.status !== 404)
      throw new Error(`thread delete failed: ${res.status}`)
    setThreads(rows => rows.filter(r => r.id !== id))
    if (id === threadId) await router.replace(`${base}/new`)
  }

  return (
    <AskMapleProvider>
      <ChatShell
        threads={threads}
        activeId={threadId}
        base={base}
        railStatus={railStatus}
        onRailRetry={loadRail}
        onDelete={deleteThread}
      >
        <ChatThread
          key={threadId}
          threadId={threadId}
          draft={threadId === "new" ? draft : undefined}
          unavailable={unavailable}
          resumeHref={threads[0] ? `${base}/${threads[0].id}` : undefined}
          onRunSettled={loadRail}
          onFirstQuestion={threadId === "new" ? startThread : undefined}
          onNotFound={() => void router.replace(`${base}/new`)}
        />
      </ChatShell>
    </AskMapleProvider>
  )
}
