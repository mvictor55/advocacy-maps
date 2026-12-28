import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { CopyEmail } from "../shared/CopyEmail"

const Note = styled.p`
  max-width: 46rem;
  margin: 1.5rem 0 0;
  padding: 0.75rem 1rem;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-text-body);
  background: var(--maple-surface-muted);
  border-left: 4px solid var(--maple-text-muted);
  border-radius: var(--maple-radius-sm);
`

/** On the pages of an issue whose bills are sorted one by one: that the
 * sorting is a draft, and where to say that a bill is in the wrong place. */
export function SortedNote() {
  const { t } = useTranslation("issues")
  return (
    <Note>
      {t("sorted.note")} {t("sorted.write")} <CopyEmail />
    </Note>
  )
}
