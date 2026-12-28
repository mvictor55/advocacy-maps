import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { DottedInternal } from "../conference/styles"
import type { TopicKey } from "../homepage/TopicChips"
import { hearingHref, issueHref } from "./catalog"
import { catalogHref } from "./session"

export const Nav = styled.nav`
  margin: 1rem 0 0.25rem;
  font-size: 0.9375rem;
`

export const Steps = styled.ol`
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
  li a {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
  }
  /* On a phone the levels would fill three lines before the page begins,
     so the trail is the level just above, as a way back. */
  @media (max-width: 47.99rem) {
    li:not(:last-child) {
      display: none;
    }
    li:last-child::before {
      content: "‹";
      font-weight: 700;
      color: var(--maple-brand-primary);
    }
  }
  /* A sub-issue's name can run to several lines; in the trail it keeps to
     one. */
  li[data-long] {
    min-width: 0;
    max-width: 100%;
  }
  li[data-long] a {
    display: block;
    line-height: 2.75rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`

/** The catalog's address for a topic's issues (IssueCatalog.tsx). */
export const topicHref = (court: number, topic: TopicKey) =>
  catalogHref(court, { hash: `topic-${topic}` })

/**
 * Where a page sits in the hierarchy: the levels above it, each a link. All
 * issues, the topic, on a sub-issue's page the issue, and on a thread's
 * page the sub-issue too. The page itself is its title, just below, so the
 * trail does not repeat it. An issue written by hand has no topic, so its
 * trail leaves that out.
 */
export function Trail({
  court,
  topic,
  issue,
  hearing
}: {
  court: number
  topic: TopicKey | null
  /** The issue above the page; none on the issue's own page. */
  issue?: { id: string; name: string }
  /** The sub-issue above a thread's page, by its hearing's number. */
  hearing?: { id: number; name: string }
}) {
  const { t } = useTranslation("issues")
  const { t: tHome } = useTranslation("homepage")
  return (
    <Nav aria-label={t("trail.label")}>
      <Steps>
        <li>
          <DottedInternal href={catalogHref(court)}>
            {t("trail.issues")}
          </DottedInternal>
        </li>
        {topic && (
          <li>
            <DottedInternal href={topicHref(court, topic)}>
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
        {issue && hearing && (
          <li data-long>
            <DottedInternal href={hearingHref(court, issue.id, hearing.id)}>
              {hearing.name}
            </DottedInternal>
          </li>
        )}
      </Steps>
    </Nav>
  )
}
