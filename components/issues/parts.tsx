import { useTranslation } from "next-i18next"
import { ReactNode, useState } from "react"
import styled from "styled-components"
import { Internal } from "../links"
import { foldMark } from "./foldMark"
import { Items, MENU_BESIDE, Nav, Toggle } from "./HearingMenu"

/** What a reader can open for more, folded away under what it is about:
 * the reasons, the method, how to read a picture. */
export const Why = styled.details`
  max-width: 46rem;
  margin: 0.75rem 0 0;
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--maple-text-body);

  summary {
    ${foldMark}
    display: flex;
    align-items: center;
    min-height: 2.25rem;
    font-weight: 600;
    color: var(--maple-brand-primary);
    cursor: pointer;
  }
  ul {
    margin: 0.375rem 0 0;
    padding-left: 1.25rem;
  }
  p {
    margin: 0 0 0.5rem;
  }
`

/** Where a section's facts come from and how to read them. It follows the
 * facts, folded, so a reader meets those first. */
export function Method({ children }: { children: ReactNode }) {
  const { t } = useTranslation("issues")
  return (
    <Why>
      <summary>{t("method")}</summary>
      <p>{children}</p>
    </Why>
  )
}

const Sticky = styled(Nav)`
  @media ${MENU_BESIDE} {
    position: sticky;
    top: 5rem;
  }
  li a {
    display: flex;
    justify-content: space-between;
    gap: 0.75rem;
    min-height: 2.5rem;
    align-items: center;
  }
`

/** A long page's sections: beside them on a wide window, and one button
 * that opens them on a phone. */
export function SectionMenu({
  parts,
  nameOf = () => undefined
}: {
  parts: [string, number | null][]
  /** What a section is called, where that is not its usual name. */
  nameOf?: (part: string) => string | undefined
}) {
  const { t } = useTranslation("issues")
  const [open, setOpen] = useState(false)
  return (
    <Sticky aria-label={t("contents")}>
      <Toggle
        type="button"
        aria-expanded={open}
        aria-controls="section-menu"
        onClick={() => setOpen(!open)}
      >
        {t("contents")}
      </Toggle>
      <Items id="section-menu" data-open={open}>
        <ul>
          {parts.map(([part, count]) => (
            <li key={part}>
              <Internal href={`#${part}`} onClick={() => setOpen(false)}>
                {nameOf(part) ?? t(`thread.nav.${part}`)}
                {count !== null && <span>{count}</span>}
              </Internal>
            </li>
          ))}
        </ul>
      </Items>
    </Sticky>
  )
}
