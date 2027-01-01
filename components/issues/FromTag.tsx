import { useTranslation } from "next-i18next"
import styled from "styled-components"

const Tag = styled.span`
  display: inline-block;
  padding: 0.125rem 0.5rem;
  font-family: var(--maple-font-body);
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.4;
  color: var(--maple-text-body);
  background: var(--maple-surface-muted);
  border: 1px solid var(--maple-surface-border);
  border-radius: var(--maple-radius-pill);

  &[data-by="committee"] {
    color: var(--maple-color-blue-subtle-text);
    background: var(--maple-color-blue-subtle-bg);
    border-color: var(--maple-color-blue-subtle-border);
  }
`

/** Who put a proposal, or a label on it, where it is: the Legislature, by the
 * committee it sent it to; AI; a person at MAPLE; or a fixed rule, which reads
 * the Legislature's record. For an exception, where what is said of the whole
 * list or box does not hold. */
export function FromTag({
  by
}: {
  by: "committee" | "ai" | "chosen" | "rule"
}) {
  const { t } = useTranslation("issues")
  return <Tag data-by={by}>{t(`record.from.${by}`)}</Tag>
}
