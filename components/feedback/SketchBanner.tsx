import { useTranslation } from "next-i18next"
import styled from "styled-components"

const Banner = styled.p`
  margin: 0;
  padding: 0.625rem 1rem;
  background: var(--maple-text-strong);
  color: var(--maple-text-inverse);
  text-align: center;
`

/**
 * Marks a sketch built from someone's idea (infra/feedback-inbox), on every
 * page. The sketch site alone sets NEXT_PUBLIC_SKETCH.
 */
export function SketchBanner() {
  const { t } = useTranslation("common")
  return process.env.NEXT_PUBLIC_SKETCH ? (
    <Banner role="note">{t("site_feedback.sketch")}</Banner>
  ) : null
}
