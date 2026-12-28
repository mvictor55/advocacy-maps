import dynamic from "next/dynamic"
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState
} from "react"
import { flags } from "../featureFlags"
import { PageContext, pagePath } from "./types"
import { useFeedbackForm } from "./useFeedbackForm"

// Loaded when it is first opened, so no page carries it.
const FeedbackDialog = dynamic(() => import("./FeedbackDialog"), { ssr: false })

const Context = createContext<{ open: () => void } | null>(null)

/** Opens the feedback dialog, or null where there is none to open. */
export const useOpenFeedback = () => useContext(Context)?.open ?? null

/** Where the person is, as the form records it. */
export function readContext(signedIn: boolean): PageContext {
  return {
    path: pagePath(window.location.href),
    title: document.title.slice(0, 300),
    screen: `${window.screen.width} × ${window.screen.height}`,
    window: `${window.innerWidth} × ${window.innerHeight}`,
    signedIn
  }
}

export function FeedbackProvider({
  signedIn,
  children
}: {
  signedIn: boolean
  children: ReactNode
}) {
  const feedback = useFeedbackForm()
  const [show, setShow] = useState(false)
  const [context, setContext] = useState<PageContext | null>(null)

  const open = useCallback(() => {
    // The page they are on now, not where they go while it is open.
    setContext(readContext(signedIn))
    setShow(true)
  }, [signedIn])
  const value = useMemo(() => ({ open }), [open])

  if (!flags().siteFeedback) return <>{children}</>
  return (
    <Context.Provider value={value}>
      {children}
      {context && (
        <FeedbackDialog
          show={show}
          onClose={() => {
            setShow(false)
            if (feedback.form.step === "sent") feedback.reset()
          }}
          feedback={feedback}
          context={context}
        />
      )}
    </Context.Provider>
  )
}
