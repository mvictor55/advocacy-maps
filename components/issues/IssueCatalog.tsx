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
import { formatBillId } from "../formatting"
import { Internal, maple } from "../links"
import {
  Catalog,
  CatalogHearing,
  CatalogIssue,
  hearingHref,
  issueHref,
  MovedThread,
  StudyOrder,
  threadHref
} from "./catalog"
import { shortTitle } from "./HearingThreads"
import { HowFar } from "./HowFar"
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
import type { Progress } from "./progress"
import { Trail } from "./Trail"

const Hearings = styled.ul`
  list-style: none;
  margin: 0.5rem 0 0;
  padding: 0;
  font-size: 0.9375rem;
  line-height: 1.5;

  li {
    position: relative;
    padding: 0.5rem 0;
    border-top: 1px solid var(--maple-surface-border);
  }
  /* The whole row opens its page, so there is a target of a size to tap. */
  li > a::after {
    content: "";
    position: absolute;
    inset: 0;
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

/** The second way in: every issue again, each opening onto its hearings.
 * Folded, so the page lists the issues once until a reader asks for all
 * the sub-issues. */
const AllFold = styled.details`
  margin-top: 0.75rem;

  > summary {
    display: flex;
    align-items: center;
    min-height: 44px;
    font-weight: 700;
    color: var(--maple-brand-primary);
    cursor: pointer;
  }
`

/** How many threads that moved an issue's page lists before saying how many
 * more there are. */
const MOVED_SHOWN = 12

/** The topics, each a label over its issues, as the guided sign-up lays
 * them out. */
const Topics = styled.div`
  display: grid;
  row-gap: 1.25rem;
  margin-top: 1rem;
`

const TopicLabel = styled.h3`
  margin: 0 0 0.5rem;
  font-family: var(--maple-font-body);
  font-size: 0.9375rem;
  font-weight: 700;
  color: var(--maple-text-muted);
  /* Clear of a pinned navbar when reached from a page's trail. */
  scroll-margin-top: 5rem;

  span {
    margin-left: 0.5rem;
    font-weight: 400;
  }
`

const IssueGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-auto-rows: 1fr;
  gap: 0.5rem;

  @media (min-width: 48rem) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
`

/** An issue to open: its name and its numbers. */
const IssueLink = styled(Internal)`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 4rem;
  padding: 0.5rem 0.625rem;
  border: 2px solid var(--maple-brand-primary);
  border-radius: var(--maple-radius-lg);
  background: var(--maple-surface-base);
  color: var(--maple-brand-primary);
  font-weight: 700;
  line-height: 1.25;
  text-align: center;
  text-decoration: none;

  > span {
    margin-top: 0.125rem;
  }
  @media (hover: hover) {
    &:hover {
      color: var(--maple-brand-primary);
      background: var(--maple-color-blue-subtle-bg);
    }
  }
  &:focus-visible {
    outline: 2px solid var(--maple-brand-primary);
    outline-offset: 2px;
  }
`

/** How many bills an issue's hearings heard, as a bar beside the busiest
 * issue's: the issues differ in size by far more than their buttons show. */
const Meter = styled.span<{ $share: number }>`
  align-self: stretch;
  height: 4px;
  margin-top: 0.5rem;
  border-radius: var(--maple-radius-pill);
  background: var(--maple-color-blue-subtle-border);

  &::before {
    content: "";
    display: block;
    width: ${p => p.$share * 100}%;
    min-width: 4px;
    height: 100%;
    border-radius: inherit;
    background: var(--maple-brand-primary);
  }
`

const IssueName = styled.h4`
  display: inline;
  margin: 0;
  font-family: var(--maple-font-body);
  font-size: 1rem;
  font-weight: 700;
  color: var(--maple-text-strong);
`

const Numbers = styled.span`
  font-size: 0.875rem;
  font-weight: 400;
  color: var(--maple-text-muted);
`

function HearingList({
  court,
  issueKey,
  hearings,
  byHearing = {}
}: {
  court: number
  /** The issue the hearings' pages sit under; without one a hearing links
   * to its own page on MAPLE. */
  issueKey?: string
  hearings: CatalogHearing[]
  /** How far each hearing's bills got, where the page has read it. */
  byHearing?: Record<number, Progress>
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
                t("bill_count", { count: hearing.billCount }),
                byHearing[hearing.id]?.passedOne
                  ? t("catalog.moved.passed", {
                      count: byHearing[hearing.id].passedOne
                    })
                  : null,
                byHearing[hearing.id]?.law
                  ? t("catalog.moved.law", { count: byHearing[hearing.id].law })
                  : null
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

function IssueNumbers({
  issue,
  later = false
}: {
  issue: CatalogIssue
  /** Whether to count the later bill numbers too, where there is room. */
  later?: boolean
}) {
  const { t } = useTranslation("issues")
  return (
    <Numbers>
      {t("catalog.sub_issues", { count: issue.hearings.length })}
      {" · "}
      {t("bill_count", { count: issue.billCount })}
      {later &&
        !!issue.laterCount &&
        ` · ${t("catalog.later", { count: issue.laterCount })}`}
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
  const most = Math.max(1, ...issues.map(issue => issue.billCount))
  return (
    <PageColumn>
      <Header>
        <Eyebrow>{t("catalog.eyebrow", { court: catalog.court })}</Eyebrow>
        <Title>{t("catalog.title")}</Title>
        <Lead>{t("catalog.lead")}</Lead>
        <Glance aria-label={t("catalog.glance")}>
          <li>{t("catalog.topics", { count: catalog.topics.length })}</li>
          <li>{t("catalog.issue_count", { count: issues.length })}</li>
          <li>{t("catalog.sub_issues", { count: catalog.subIssueCount })}</li>
          <li>{t("bill_count", { count: catalog.billCount })}</li>
          {catalog.laterCount !== null && (
            <li>{t("catalog.later", { count: catalog.laterCount })}</li>
          )}
        </Glance>
        <About>
          <summary>{t("catalog.about.summary")}</summary>
          <p>{t("catalog.about.issues")}</p>
          <p>{t("catalog.about.sub_issues")}</p>
          <p>{t("catalog.about.later")}</p>
          <p>{t("catalog.about.limits")}</p>
        </About>
      </Header>
      <Section aria-labelledby="pick-title">
        <SectionTitle id="pick-title">{t("catalog.pick_title")}</SectionTitle>
        <Line>{t("catalog.pick_lead")}</Line>
        <Topics>
          {catalog.topics.map(topic => (
            <div key={topic.key}>
              <TopicLabel id={`topic-${topic.key}`}>
                {tHome(`topics.${topic.key}`)}
                <span>{t("bill_count", { count: topic.billCount })}</span>
              </TopicLabel>
              <IssueGrid>
                {topic.issues.map(issue => (
                  <IssueLink
                    key={issue.key}
                    href={issueHref(catalog.court, issue.key)}
                  >
                    {t(`catalog.issues.${issue.key}`)}
                    <IssueNumbers issue={issue} />
                    <Meter $share={issue.billCount / most} aria-hidden />
                  </IssueLink>
                ))}
              </IssueGrid>
            </div>
          ))}
        </Topics>
      </Section>
      {catalog.progress && (
        <HowFar progress={catalog.progress} scope="session" />
      )}
      <Section aria-labelledby="all-title">
        <SectionTitle id="all-title">{t("catalog.all_title")}</SectionTitle>
        <Line>{t("catalog.all_lead")}</Line>
        <AllFold>
          <summary>
            {t("catalog.all_show", { count: catalog.subIssueCount })}
          </summary>
          <Topics>
            {catalog.topics.map(topic => (
              <div key={topic.key}>
                <TopicLabel>{tHome(`topics.${topic.key}`)}</TopicLabel>
                {topic.issues.map(issue => (
                  <IssueFold key={issue.key}>
                    <summary>
                      <IssueName>{t(`catalog.issues.${issue.key}`)}</IssueName>
                      <IssueNumbers issue={issue} later />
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
              </div>
            ))}
          </Topics>
        </AllFold>
      </Section>
      <Section aria-labelledby="money-title">
        <SectionTitle id="money-title">{t("money.title")}</SectionTitle>
        <Line>
          {t("catalog.money_lead")}{" "}
          <DottedInternal href={`/issues/${catalog.court}/budget-and-bonds`}>
            {t("catalog.money_link")}
          </DottedInternal>
        </Line>
      </Section>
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
  issue,
  moved = null,
  byHearing = {},
  study = []
}: {
  court: number
  issue: CatalogIssue
  /** The study orders that took the issue's bills. */
  study?: StudyOrder[]
  /** The issue's threads that passed a chamber; null where they could not
   * be read. */
  moved?: MovedThread[] | null
  byHearing?: Record<number, Progress>
}) {
  const { t } = useTranslation("issues")
  const { t: tHome } = useTranslation("homepage")
  return (
    <PageColumn>
      <Trail court={court} topic={issue.topic} />
      <Header>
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
          {issue.laterCount !== null && (
            <li>{t("catalog.later", { count: issue.laterCount })}</li>
          )}
        </Glance>
      </Header>
      {issue.progress && <HowFar progress={issue.progress} scope="issue" />}
      {moved && (
        <Section aria-labelledby="moved-title">
          <SectionTitle id="moved-title">
            {t("catalog.moved.title")}
          </SectionTitle>
          {moved.length === 0 ? (
            <Line>{t("catalog.moved.none")}</Line>
          ) : (
            <>
              <Line>{t("catalog.moved.lead")}</Line>
              <Hearings>
                {moved.slice(0, MOVED_SHOWN).map(thread => (
                  <li key={thread.billId}>
                    <DottedInternal
                      href={threadHref(
                        court,
                        issue.key,
                        thread.hearingId,
                        thread.id
                      )}
                    >
                      {thread.title
                        ? shortTitle(thread.title)
                        : formatBillId(thread.billId)}
                    </DottedInternal>
                    <Meta>
                      {[
                        t(`hearing.status.${thread.stage}`),
                        formatBillId(thread.billId),
                        thread.hearings > 1
                          ? t("catalog.moved.hearings", {
                              count: thread.hearings
                            })
                          : null
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </Meta>
                  </li>
                ))}
              </Hearings>
              {moved.length > MOVED_SHOWN && (
                <Line>
                  {t("catalog.moved.more", {
                    count: moved.length - MOVED_SHOWN
                  })}
                </Line>
              )}
            </>
          )}
        </Section>
      )}
      <Section aria-labelledby="sub-issues-title">
        <SectionTitle id="sub-issues-title">
          {t("catalog.sub_issues_title")}
        </SectionTitle>
        {issue.hearings.length > 0 ? (
          <HearingList
            court={court}
            issueKey={issue.key}
            hearings={issue.hearings}
            byHearing={byHearing}
          />
        ) : (
          <Line>{t("catalog.no_hearings")}</Line>
        )}
      </Section>
      {study.length > 0 && (
        <Section id="study" aria-labelledby="study-title">
          <SectionTitle id="study-title">
            {t("catalog.study.title")}
          </SectionTitle>
          <Line>
            {t("catalog.study.lead", {
              count: study.reduce((n, order) => n + order.bills.length, 0)
            })}
          </Line>
          {study.map(order => (
            <IssueFold key={order.id}>
              <summary>
                <IssueName>
                  {t("catalog.study.order", { bill: formatBillId(order.id) })}
                </IssueName>
                <span>{t("bill_count", { count: order.bills.length })}</span>
              </summary>
              <Line>
                {order.title && `${order.title} `}
                <DottedInternal href={maple.bill({ court, id: order.id })}>
                  {t("catalog.study.record", { bill: formatBillId(order.id) })}
                </DottedInternal>
              </Line>
              <Hearings>
                {order.bills.map(bill => (
                  <li key={bill.id}>
                    <DottedInternal
                      href={threadHref(
                        court,
                        issue.key,
                        bill.hearingId,
                        bill.id
                      )}
                    >
                      {bill.title
                        ? shortTitle(bill.title)
                        : formatBillId(bill.id)}
                    </DottedInternal>
                    <Meta>{formatBillId(bill.id)}</Meta>
                  </li>
                ))}
              </Hearings>
            </IssueFold>
          ))}
        </Section>
      )}
    </PageColumn>
  )
}
