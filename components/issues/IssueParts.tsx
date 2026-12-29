import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { DottedInternal } from "../conference/styles"
import { Internal } from "../links"
import { partHref } from "./address"
import { sessionOver } from "./session"
import { listParts, SubIssueMenuRead } from "./subIssues"
import { usePartName } from "./usePartName"

const Parts = styled.section`
  margin-bottom: 1.5rem;
  padding: 1rem;
  background: var(--maple-surface-base);
  border: 1px solid var(--maple-surface-border);
  border-radius: var(--maple-radius-xl);

  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(18rem, 100%), 1fr));
    gap: 0 1.5rem;
    margin: 0.5rem 0 0;
    padding: 0;
    list-style: none;
  }
  li {
    border-top: 1px solid var(--maple-surface-border);
  }
  li a {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
    height: 100%;
    min-height: 2.75rem;
    padding: 0.375rem 0.25rem;
    line-height: 1.3;
    color: var(--maple-brand-primary);
    text-decoration: none;
  }
  li a:hover {
    background: var(--maple-color-blue-subtle-bg);
  }
  li a:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: -2px;
  }
  li b {
    font-weight: 600;
  }
  li span {
    flex: none;
    font-size: 0.875rem;
    color: var(--maple-text-muted);
  }
`

const Head = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.25rem 1.5rem;

  h2 {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 700;
    color: var(--maple-text-strong);
  }
  a {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
    font-weight: 700;
    color: var(--maple-brand-primary);
  }
`

const Small = styled.p`
  margin: 0;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-text-muted);
`

/** Where the list of proposals is on an issue's page. */
export const PROPOSALS = "proposals"

/**
 * The parts of an issue that goes by sub-issues, near the top of its page:
 * the one list of them, open on a phone and a wide screen alike, each with how
 * many proposals it holds. It is how a reader narrows the issue, and where
 * they find a part to follow. The proposals are below, a link away.
 *
 * On a part's own page the others are beside the list (SubIssueMenu.tsx).
 */
export function IssueParts({
  court,
  issueKey,
  menu,
  count
}: {
  court: number
  issueKey: string
  menu: SubIssueMenuRead
  /** How many proposals the issue's page lists. */
  count: number
}) {
  const { t } = useTranslation("issues")
  const partName = usePartName()
  const parts = listParts(menu)
  if (parts.length === 0) return null
  const elsewhere = count - parts.reduce((sum, { count }) => sum + count, 0)
  return (
    <Parts aria-labelledby="parts-title">
      <Head>
        <h2 id="parts-title">{t("sub_issue.menu.title")}</h2>
        {count > 0 && (
          <a href={`#${PROPOSALS}`}>
            {t("sub_issue.menu.to_proposals", { count })}
          </a>
        )}
      </Head>
      {!sessionOver(court) && <Small>{t("sub_issue.menu.follow")}</Small>}
      {elsewhere > 0 && (
        <Small>{t("sub_issue.menu.elsewhere", { count: elsewhere })}</Small>
      )}
      <ul>
        {parts.map(({ part, name, count }) => (
          <li key={String(part)}>
            <Internal href={partHref(court, issueKey, part)}>
              <b>{partName(issueKey, part, name)}</b>
              <span>
                {count > 0
                  ? t("sub_issue.count", { count })
                  : t("sub_issue.none")}
              </span>
            </Internal>
          </li>
        ))}
      </ul>
      {menu.related.length > 0 && (
        <Small className="mt-3">
          {t("sub_issue.menu.related")}:{" "}
          {menu.related.map(({ id, issue, name }, i) => (
            <span key={id}>
              {i > 0 && ", "}
              <DottedInternal href={partHref(court, issue, id)}>
                {name}
              </DottedInternal>{" "}
              ({t(`catalog.issues.${issue}`)})
            </span>
          ))}
        </Small>
      )}
    </Parts>
  )
}
