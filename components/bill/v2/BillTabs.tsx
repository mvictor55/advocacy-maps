import Link from "next/link"
import { useTranslation } from "next-i18next"
import { useEffect, useRef } from "react"
import styled from "styled-components"
import { sectionId, TabKey, useBillUrlState } from "./useBillUrlState"

export type TabSpec = {
  key: TabKey
  /** How many there are of what the tab holds. None, or not known yet,
   * shows no number: a 0 reads as an answer the tab may not give, as on a
   * bill heard under another number. */
  count?: number
  /** Something else the tab holds, counted apart and named: "7 cosigns". */
  also?: string
  /** The label's key in the billPage translations, where it isn't the
   * tab's own (`tabs.<key>`). */
  labelKey?: string
}

/** Beside the sidebar the strip stays at the top of the window as the page
 * scrolls, as the phone's does (JumpNav), so every tab is one click away. */
const Nav = styled.nav`
  position: sticky;
  top: 0;
  z-index: 10;
  background: var(--maple-surface-page);
  display: flex;
  gap: 2px;
  border-bottom: 1px solid var(--maple-border-default);
  margin: var(--maple-space-sm) 0 var(--maple-space-lg);
  overflow-x: auto;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;

  &::-webkit-scrollbar {
    display: none;
  }

  a {
    padding: 0.625rem 0.875rem;
    font-size: 0.925rem;
    font-weight: 600;
    color: var(--maple-text-body);
    border-bottom: 3px solid transparent;
    white-space: nowrap;
    margin-bottom: -1px;
    text-decoration: none;
  }

  /* Closer together where the tabs sit beside the sidebar, so all six fit
     the column from 1200px up without scrolling the strip sideways. */
  @media (min-width: 768px) and (max-width: 1399.98px) {
    a {
      padding-left: 0.5rem;
      padding-right: 0.5rem;
    }
  }

  a:hover {
    color: var(--maple-text-strong);
    background: var(--maple-surface-base);
  }

  a[aria-current="page"] {
    color: var(--bs-primary);
    border-bottom-color: var(--bs-primary);
  }

  a:focus-visible {
    outline: 3px solid var(--maple-focus-border);
    outline-offset: -3px;
  }

  .count {
    display: inline-block;
    font-weight: 600;
    font-size: 0.75rem;
    line-height: 1.2rem;
    min-width: 1.2rem;
    text-align: center;
    padding: 0 0.4rem;
    margin-left: 0.35rem;
    border-radius: var(--maple-radius-pill);
    background: var(--maple-color-gray-subtle-bg);
    color: var(--maple-text-body);
  }
`

/**
 * The strip on the long page: links that jump down to each section. It stays
 * at the top of the window as the page scrolls, edge to edge, so the other
 * sections are always one tap away.
 */
const JumpNav = styled(Nav)`
  margin-left: calc(var(--bs-gutter-x, 1.5rem) * -0.5);
  margin-right: calc(var(--bs-gutter-x, 1.5rem) * -0.5);
  padding: 0 calc(var(--bs-gutter-x, 1.5rem) * 0.5);
`

/** What follows a tab's label. */
const Counts = ({ count, also }: Pick<TabSpec, "count" | "also">) => (
  <>
    {!!count && <span className="count">{count}</span>}
    {also && <span className="count">{also}</span>}
  </>
)

/** Keeps the active tab in view when the strip scrolls sideways. */
function scrollIntoStrip(strip: HTMLElement, tab: HTMLElement) {
  const left = tab.offsetLeft - strip.offsetLeft
  const right = left + tab.offsetWidth
  if (left < strip.scrollLeft) strip.scrollLeft = Math.max(0, left - 16)
  else if (right > strip.scrollLeft + strip.clientWidth)
    strip.scrollLeft = right - strip.clientWidth + 16
}

/**
 * The section strip. Each tab is a link, so a tab can be opened in a new
 * window and Back and Forward move between sections. The open tab carries
 * `aria-current="page"`. On the long page every section is open, so the
 * strip is plain links that jump to each one.
 */
export function BillTabs({ tabs }: { tabs: TabSpec[] }) {
  const { t } = useTranslation("billPage")
  const { tab: active, hrefForTab, layout } = useBillUrlState()
  const stripRef = useRef<HTMLElement>(null)

  const topRef = useRef<HTMLDivElement>(null)
  const opened = useRef(active)

  useEffect(() => {
    const strip = stripRef.current
    const current = strip?.querySelector<HTMLElement>('a[aria-current="page"]')
    if (strip && current) scrollIntoStrip(strip, current)
    // A tab opened from far down another starts at its own top, not as far
    // down as the reader had got.
    if (opened.current !== active) {
      opened.current = active
      const top = topRef.current
      if (top && top.getBoundingClientRect().top < 0)
        top.scrollIntoView?.({ behavior: "instant" })
    }
  }, [active])

  if (layout === "sections")
    return (
      <JumpNav aria-label={t("tabs.jumpAriaLabel")}>
        {tabs.map(({ key, count, also, labelKey }) => (
          <a key={key} href={`#${sectionId(key)}`}>
            {t(labelKey ?? `tabs.${key}`)}
            <Counts count={count} also={also} />
          </a>
        ))}
      </JumpNav>
    )

  return (
    <>
      <div ref={topRef} />
      <Nav ref={stripRef} aria-label={t("tabs.ariaLabel")}>
        {tabs.map(({ key, count, also, labelKey }) => (
          <Link
            key={key}
            href={hrefForTab(key)}
            shallow
            scroll={false}
            aria-current={key === active ? "page" : undefined}
          >
            {t(labelKey ?? `tabs.${key}`)}
            <Counts count={count} also={also} />
          </Link>
        ))}
      </Nav>
    </>
  )
}
