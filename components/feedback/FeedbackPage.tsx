import { useTranslation } from "next-i18next"
import { useEffect, useState } from "react"
import styled from "styled-components"
import { useAuth } from "../auth"
import { readContext } from "./FeedbackContext"
import { FeedbackPanel } from "./FeedbackPanel"
import { PageContext, pagePath } from "./types"
import { useFeedbackForm } from "./useFeedbackForm"

const Sheet = styled.div`
  max-width: 40rem;
  margin: 2rem auto 3rem;
  padding: 1.75rem;
  border: 1px solid var(--maple-surface-border);
  border-radius: var(--maple-radius-xl);
  background: var(--maple-surface-base);

  h1 {
    margin: 0 0 1rem;
    font-family: var(--maple-font-heading);
    font-size: 1.75rem;
    font-weight: 700;
    color: var(--maple-text-strong);
  }
  @media (max-width: 767.98px) {
    margin: 0;
    padding: 1.25rem 1rem 2rem;
    border-width: 0 0 1px;
    border-radius: 0;
  }
`

/** The page they came here from, if it was one of the site's. */
function cameFrom(): string | null {
  try {
    const from = new URL(document.referrer)
    return from.host === window.location.host ? pagePath(from.href) : null
  } catch {
    return null
  }
}

/** The feedback form at an address of its own, for links from outside the
 * site and from emails. */
export function FeedbackPage() {
  const { t } = useTranslation("common")
  const { authenticated } = useAuth()
  const feedback = useFeedbackForm()
  const [context, setContext] = useState<PageContext | null>(null)
  useEffect(() => {
    const here = readContext(authenticated)
    const from = cameFrom()
    setContext(from ? { ...here, path: from, title: "" } : here)
  }, [authenticated])
  return (
    <Sheet>
      <h1>{t("site_feedback.title")}</h1>
      {context && <FeedbackPanel feedback={feedback} context={context} />}
    </Sheet>
  )
}
