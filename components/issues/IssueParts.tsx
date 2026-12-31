import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { DottedInternal } from "../conference/styles"
import { Internal } from "../links"
import { issueHref, partHref, partSegment } from "./address"
import { foldMark } from "./foldMark"
import { CHOSEN, PERSON, sortedQuery } from "./ProposalList"
import { sessionOver } from "./session"
import { FromTag } from "./FromTag"
import { ElsewhereEntry, listParts, SubIssueMenuRead } from "./subIssues"
import { inSentence, usePartName } from "./usePartName"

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

/** One group of the card, clear of the one over it. */
const Group = styled.div`
  & + & {
    margin-top: 1.25rem;
    padding-top: 1.25rem;
    border-top: 1px solid var(--maple-surface-border);
  }
`

/** Another issue's proposals, opening to that issue's parts. */
const Opens = styled.details`
  summary {
    ${foldMark}
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.75rem;
    padding: 0.375rem 0.25rem;
    font-weight: 600;
    line-height: 1.3;
    color: var(--maple-brand-primary);
    cursor: pointer;
  }
  summary:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: -2px;
  }
  summary span {
    margin-left: auto;
    font-size: 0.875rem;
    font-weight: 400;
    color: var(--maple-text-muted);
  }
  > ul {
    margin: 0 0 0.75rem;
    padding-left: 1rem;
  }
`

const Head = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.25rem 1.5rem;

  h2 {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem 0.5rem;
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

/** What the issue's committee heard whose sub-issues are other issues'. Each
 * narrows the list below; an issue many of them are in opens to its parts. */
function Elsewhere({
  court,
  issueKey,
  entries
}: {
  court: number
  issueKey: string
  entries: ElsewhereEntry[]
}) {
  const { t } = useTranslation("issues")
  const partName = usePartName()
  const link = (issue: string | null, part?: string) => ({
    href: `${issueHref(court, issueKey)}${sortedQuery(
      issue,
      part
    )}#${PROPOSALS}`,
    shallow: true
  })
  const many = (count: number) => <span>{t("sub_issue.count", { count })}</span>
  const opened = entries.filter(({ parts }) => parts.length > 0)
  const plain = entries.filter(({ parts }) => parts.length === 0)
  return (
    <>
      {opened.map(({ issue, count, parts }) => (
        <Opens key={issue}>
          <summary>
            {t(`catalog.issues.${issue}`)}
            {many(count)}
          </summary>
          <ul>
            <li>
              <Internal {...link(issue)}>
                <b>{t("sub_issue.menu.to_proposals", { count })}</b>
              </Internal>
            </li>
            {parts.map(({ part, name, count }) => (
              <li key={String(part)}>
                <Internal {...link(issue, partSegment(part))}>
                  <b>{partName(issue!, part, name)}</b>
                  {many(count)}
                </Internal>
              </li>
            ))}
          </ul>
        </Opens>
      ))}
      {plain.length > 0 && (
        <ul>
          {plain.map(({ issue, count }) => (
            <li key={issue ?? "many"}>
              <Internal {...link(issue)}>
                <b>
                  {issue
                    ? t(`catalog.issues.${issue}`)
                    : t("sub_issue.many.name")}
                </b>
                {many(count)}
              </Internal>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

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
  const { elsewhere, chosen, onePerson } = menu
  // One with two of the issue's sub-issues is counted under both.
  const twice = parts.reduce((sum, { count }) => sum + count, 0) > menu.own
  const issueName = inSentence(t(`catalog.issues.${issueKey}`))
  return (
    <Parts aria-labelledby="parts-title">
      <Group>
        <Head>
          <h2 id="parts-title">
            {t("sub_issue.menu.title")}
            <FromTag by="ai" />
          </h2>
          {count > 0 && (
            <a href={`#${PROPOSALS}`}>
              {t("sub_issue.menu.to_proposals", { count })}
            </a>
          )}
        </Head>
        <Small>
          {t("record.sorted_lead")}
          {twice && ` ${t("record.counted_twice")}`}
        </Small>
        {!sessionOver(court) && <Small>{t("sub_issue.menu.follow")}</Small>}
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
      </Group>
      {elsewhere && elsewhere.length > 0 && (
        <Group role="group" aria-labelledby="elsewhere-title">
          <Head>
            <h2 id="elsewhere-title">
              {t("record.elsewhere")}
              <FromTag by="committee" />
            </h2>
          </Head>
          <Small>{t("record.elsewhere_lead", { issue: issueName })}</Small>
          <Elsewhere court={court} issueKey={issueKey} entries={elsewhere} />
        </Group>
      )}
      {onePerson > 0 && (
        <Group role="group" aria-labelledby="person-title">
          <Head>
            <h2 id="person-title">
              {t("label.one_person.name")}
              <FromTag by="ai" />
            </h2>
            <Internal
              href={`${issueHref(court, issueKey)}${sortedQuery(
                PERSON
              )}#${PROPOSALS}`}
              shallow
            >
              {t("record.added_see", { count: onePerson })}
            </Internal>
          </Head>
          <Small>{t("label.one_person.lead")}</Small>
        </Group>
      )}
      {chosen > 0 && (
        <Group role="group" aria-labelledby="chosen-title">
          <Head>
            <h2 id="chosen-title">
              {t("record.added")}
              <FromTag by="chosen" />
            </h2>
            <Internal
              href={`${issueHref(court, issueKey)}${sortedQuery(
                CHOSEN
              )}#${PROPOSALS}`}
              shallow
            >
              {t("record.added_see", { count: chosen })}
            </Internal>
          </Head>
          <Small>
            {t("record.added_lead", {
              issue: issueName,
              count: chosen
            })}
          </Small>
        </Group>
      )}
    </Parts>
  )
}
