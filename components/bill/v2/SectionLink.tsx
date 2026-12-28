import Link from "next/link"
import { ReactNode } from "react"
import { sectionId, TabKey, useBillUrlState } from "./useBillUrlState"

/**
 * A link to one of the page's sections. Where the page has tabs it opens the
 * tab, with the tab in the URL; where the sections run down one long page it
 * jumps to the section.
 */
export function SectionLink({
  tab,
  className,
  children
}: {
  tab: TabKey
  className?: string
  children: ReactNode
}) {
  const { layout, hrefForTab } = useBillUrlState()
  return layout === "sections" ? (
    <a href={`#${sectionId(tab)}`} className={className}>
      {children}
    </a>
  ) : (
    <Link href={hrefForTab(tab)} shallow scroll={false} className={className}>
      {children}
    </Link>
  )
}
