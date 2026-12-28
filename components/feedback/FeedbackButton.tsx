import FeedbackOutlinedIcon from "@mui/icons-material/FeedbackOutlined"
import { useTranslation } from "next-i18next"
import { useRouter } from "next/router"
import { ReactNode } from "react"
import styled from "styled-components"
import { Internal } from "../links"
import { useOpenFeedback } from "./FeedbackContext"

const TextButton = styled.button`
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-weight: 700;
  vertical-align: baseline;

  /* Over the site's rule that takes the line off buttons. */
  *:root & {
    text-decoration: underline;
    text-underline-offset: 0.16em;
  }

  &:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }
`

/** "Send feedback" in a line of text: opens the form over the page, or goes to
 * its own page where there is no dialog to open. */
export function FeedbackButton({ children }: { children?: ReactNode }) {
  const { t } = useTranslation("common")
  const open = useOpenFeedback()
  const label = children ?? t("site_feedback.open")
  return open ? (
    <TextButton type="button" onClick={open}>
      {label}
    </TextButton>
  ) : (
    <Internal href="/feedback">{label}</Internal>
  )
}

/* Under the site's own dialogs and pickers (z-index 1035 and up), over the
   page and what sticks to its top. */
const Launcher = styled.button`
  position: fixed;
  right: 1rem;
  bottom: 1rem;
  z-index: 1030;
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  min-height: 2.75rem;
  padding: 0.5rem 1rem;
  border: 1px solid var(--maple-surface-base);
  border-radius: var(--maple-radius-pill);
  background: var(--maple-brand-primary);
  color: var(--maple-text-inverse);
  font-family: var(--maple-font-heading);
  font-size: 0.9375rem;
  font-weight: 500;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.25);

  svg {
    font-size: 1.25rem;
  }

  &:hover {
    background: var(--maple-brand-primary-strong);
  }
  &:focus-visible {
    outline: 3px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }

  /* The icon alone on a phone, where it would cover more of the page. */
  @media (max-width: 767.98px) {
    width: 2.75rem;
    padding: 0;
    justify-content: center;
    .words {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  }
  @media print {
    display: none;
  }
`

/** Pages with something of their own at the foot of the window, or the form
 * itself. Their footer still has the link. */
const WITHOUT = ["/feedback", "/chat/[threadId]"]

/** The button at the corner of every page. */
export function FeedbackLauncher() {
  const { t } = useTranslation("common")
  const { pathname } = useRouter()
  const open = useOpenFeedback()
  if (!open || WITHOUT.includes(pathname)) return null
  return (
    <Launcher type="button" onClick={open}>
      <FeedbackOutlinedIcon aria-hidden />
      <span className="words">{t("site_feedback.launcher")}</span>
    </Launcher>
  )
}
