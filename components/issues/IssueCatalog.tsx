import { DateTime } from "luxon"
import { useTranslation } from "next-i18next"
import styled from "styled-components"
import {
  DottedInternal,
  Eyebrow,
  PageColumn,
  Title
} from "../conference/styles"
import { timeZone } from "../db/events"
import {
  Catalog,
  CatalogHearing,
  CatalogIssue,
  hearingHref,
  issueHref
} from "./catalog"
import {
  About,
  formatDate,
  Glance,
  Header,
  Lead,
  Line,
  Section,
  SectionTitle
} from "./IssueDetails"

const Hearings = styled.ul`
  list-style: none;
  margin: 0.5rem 0 0;
  padding: 0;
  font-size: 0.9375rem;
  line-height: 1.5;

  li {
    padding: 0.5rem 0;
    border-top: 1px solid var(--maple-surface-border);
  }
`

/** A hearing's date, committee and number of bills, under its name. */
const Meta = styled.span`
  display: block;
  font-size: 0.875rem;
  color: var(--maple-text-muted);
`

/** An issue in the catalog: its name and numbers, opening its sub-issues. */
const IssueFold = styled.details`
  border-top: 1px solid var(--maple-surface-border);

  summary {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.25rem 1rem;
    padding: 0.75rem 0;
    min-height: 44px;
    cursor: pointer;
  }
  &[open] {
    padding-bottom: 0.75rem;
  }
`

const IssueName = styled.h3`
  display: inline;
  margin: 0;
  font-family: var(--maple-font-body);
  font-size: 1rem;
  font-weight: 700;
  color: var(--maple-text-strong);
`

const Numbers = styled.span`
  font-size: 0.875rem;
  color: var(--maple-text-muted);
`

function HearingList({
  court,
  issueKey,
  hearings
}: {
  court: number
  /** The issue the hearings' pages sit under; without one a hearing links
   * to its own page on MAPLE. */
  issueKey?: string
  hearings: CatalogHearing[]
}) {
  const { t, i18n } = useTranslation("issues")
  return (
    <Hearings>
      {hearings.map(hearing => {
        const date = formatDate(
          DateTime.fromMillis(hearing.startsAt, { zone: timeZone }),
          i18n.language,
          DateTime.DATE_MED
        )
        return (
          <li key={hearing.id}>
            <DottedInternal
              href={
                issueKey
                  ? hearingHref(court, issueKey, hearing.id)
                  : `/hearing/${hearing.id}`
              }
            >
              {hearing.label || t("catalog.unnamed")}
            </DottedInternal>
            <Meta>
              {[
                date,
                hearing.committee,
                t("bill_count", { count: hearing.billCount })
              ]
                .filter(Boolean)
                .join(" · ")}
            </Meta>
          </li>
        )
      })}
    </Hearings>
  )
}

function IssueNumbers({ issue }: { issue: CatalogIssue }) {
  const { t } = useTranslation("issues")
  return (
    <Numbers>
      {t("catalog.sub_issues", { count: issue.hearings.length })}
      {" · "}
      {t("bill_count", { count: issue.billCount })}
    </Numbers>
  )
}

/**
 * The catalog's page: the session's hearings as a hierarchy. Topics, each
 * with its issues, each issue opening onto its sub-issues, which are the
 * hearings its committee held under the committee's own name for each.
 */
export function IssueCatalog({ catalog }: { catalog: Catalog }) {
  const { t } = useTranslation("issues")
  const { t: tHome } = useTranslation("homepage")
  const issues = catalog.topics.flatMap(topic => topic.issues)
  return (
    <PageColumn>
      <Header>
        <Eyebrow>{t("catalog.eyebrow", { court: catalog.court })}</Eyebrow>
        <Title>{t("catalog.title")}</Title>
        <Lead>{t("catalog.lead")}</Lead>
        <Glance aria-label={t("catalog.glance")}>
          <li>{t("catalog.topics", { count: catalog.topics.length })}</li>
          <li>{t("catalog.issue_count", { count: issues.length })}</li>
          <li>{t("catalog.sub_issues", { count: catalog.hearingCount })}</li>
          <li>{t("bill_count", { count: catalog.billCount })}</li>
        </Glance>
        <About>
          <summary>{t("catalog.about.summary")}</summary>
          <p>{t("catalog.about.issues")}</p>
          <p>{t("catalog.about.sub_issues")}</p>
          <p>{t("catalog.about.limits")}</p>
        </About>
      </Header>
      {catalog.topics.map(topic => (
        <Section key={topic.key} aria-labelledby={`topic-${topic.key}`}>
          <SectionTitle id={`topic-${topic.key}`}>
            {tHome(`topics.${topic.key}`)}
          </SectionTitle>
          {topic.issues.map(issue => (
            <IssueFold key={issue.key}>
              <summary>
                <IssueName>{t(`catalog.issues.${issue.key}`)}</IssueName>
                <IssueNumbers issue={issue} />
              </summary>
              <DottedInternal href={issueHref(catalog.court, issue.key)}>
                {t("catalog.open_issue")}
              </DottedInternal>
              <HearingList
                court={catalog.court}
                issueKey={issue.key}
                hearings={issue.hearings}
              />
            </IssueFold>
          ))}
        </Section>
      ))}
      {catalog.unplaced.length > 0 && (
        <Section aria-labelledby="unplaced-title">
          <SectionTitle id="unplaced-title">
            {t("catalog.unplaced_title")}
          </SectionTitle>
          <Line>{t("catalog.unplaced_lead")}</Line>
          <HearingList court={catalog.court} hearings={catalog.unplaced} />
        </Section>
      )}
    </PageColumn>
  )
}

/** A catalog issue's page: its name and its sub-issues, each a hearing that
 * opens onto its bills and threads. */
export function IssueOutline({
  court,
  issue
}: {
  court: number
  issue: CatalogIssue
}) {
  const { t } = useTranslation("issues")
  const { t: tHome } = useTranslation("homepage")
  return (
    <PageColumn>
      <Header>
        <p>
          <DottedInternal href="/issues">{t("catalog.back")}</DottedInternal>
        </p>
        <Eyebrow>
          {t("catalog.issue_eyebrow", {
            topic: tHome(`topics.${issue.topic}`),
            court
          })}
        </Eyebrow>
        <Title>{t(`catalog.issues.${issue.key}`)}</Title>
        <Lead>{t("catalog.issue_lead")}</Lead>
        <Glance aria-label={t("glance.label")}>
          <li>{t("catalog.sub_issues", { count: issue.hearings.length })}</li>
          <li>{t("bill_count", { count: issue.billCount })}</li>
        </Glance>
      </Header>
      <Section aria-labelledby="sub-issues-title">
        <SectionTitle id="sub-issues-title">
          {t("catalog.sub_issues_title")}
        </SectionTitle>
        {issue.hearings.length > 0 ? (
          <HearingList
            court={court}
            issueKey={issue.key}
            hearings={issue.hearings}
          />
        ) : (
          <Line>{t("catalog.no_hearings")}</Line>
        )}
      </Section>
    </PageColumn>
  )
}
