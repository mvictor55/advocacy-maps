import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { DottedInternal } from "../conference/styles"
import type { TopicKey } from "../homepage/TopicChips"
import { issueHref } from "./catalog"

const Nav = styled.nav`
  margin: 1rem 0 0.25rem;
  font-size: 0.9375rem;
`

const Steps = styled.ol`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  column-gap: 0.5rem;

  li {
    display: flex;
    align-items: center;
    column-gap: 0.5rem;
    /* A row tall enough to tap. */
    min-height: 2.75rem;
  }
  li + li::before {
    content: "/";
    color: var(--maple-text-muted);
  }
`

const Here = styled.span`
  font-weight: 700;
  color: var(--maple-text-strong);
`

/** The catalog's address for a topic's issues (IssueCatalog.tsx). */
export const topicHref = (topic: TopicKey) => `/issues#topic-${topic}`

/**
 * Where a page sits in the hierarchy: all issues, the topic, the issue and,
 * on a sub-issue's page, the sub-issue. Each level above the page links to
 * it. An issue written by hand has no topic, so its trail leaves that out.
 */
export function Trail({
  court,
  topic,
  issue,
  here
}: {
  court: number
  topic: TopicKey | null
  /** The issue above the page; none on the issue's own page. */
  issue?: { id: string; name: string }
  /** The page itself, as its title names it. */
  here: string
}) {
  const { t } = useTranslation("issues")
  const { t: tHome } = useTranslation("homepage")
  return (
    <Nav aria-label={t("trail.label")}>
      <Steps>
        <li>
          <DottedInternal href="/issues">{t("trail.issues")}</DottedInternal>
        </li>
        {topic && (
          <li>
            <DottedInternal href={topicHref(topic)}>
              {tHome(`topics.${topic}`)}
            </DottedInternal>
          </li>
        )}
        {issue && (
          <li>
            <DottedInternal href={issueHref(court, issue.id)}>
              {issue.name}
            </DottedInternal>
          </li>
        )}
        <li>
          <Here aria-current="page">{here}</Here>
        </li>
      </Steps>
    </Nav>
  )
}
