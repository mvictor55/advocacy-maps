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

  &[data-by="record"] {
    color: var(--maple-color-blue-subtle-text);
    background: var(--maple-color-blue-subtle-bg);
    border-color: var(--maple-color-blue-subtle-border);
  }
`

/** Whose word something is: the Legislature's record, MAPLE's sorting, or a
 * second place MAPLE chose. */
export function FromTag({ by }: { by: "record" | "maple" | "chosen" }) {
  const { t } = useTranslation("issues")
  return <Tag data-by={by}>{t(`record.from.${by}`)}</Tag>
}
