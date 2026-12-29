import { useEffect, useState } from "react"
import { useAuth } from "components/auth"
import { chatFetch } from "components/chat/chatFetch"

export type Office =
  | { state: "loading" | "signedOut" | "closed" | "failed" }
  | { state: "open"; memberCode: string }

/** Whose office the reader may open, as the server says (pages/api/my-office).
 * The page shows nothing of an office until it has answered. */
export function useOffice() {
  const { user, loading, claims } = useAuth()
  const uid = user?.uid
  const [office, setOffice] = useState<Office>({ state: "loading" })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (loading) return
    if (!uid) return setOffice({ state: "signedOut" })
    let live = true
    setOffice({ state: "loading" })
    chatFetch("/api/my-office")
      .then(async res => {
        const office: Office = res.ok
          ? { state: "open", memberCode: (await res.json()).memberCode }
          : { state: res.status === 403 ? "closed" : "failed" }
        if (live) setOffice(office)
      })
      .catch(() => live && setOffice({ state: "failed" }))
    return () => {
      live = false
    }
    // Asked again when the account's role changes, as when it is approved.
  }, [uid, loading, claims?.role, attempt])

  return { office, retry: () => setAttempt(a => a + 1) }
}
