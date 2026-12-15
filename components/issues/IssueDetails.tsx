import { DateTime } from "luxon"
import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { isSitting } from "../../functions/src/shared"
import {
  Card,
  CardTitle,
  DottedInternal,
  Eyebrow,
  PageColumn,
  Title
} from "../conference/styles"
import { timeZone } from "../db/events"
import { formatBillId } from "../formatting"
import { maple } from "../links"
import type {
  BillGroup,
  IssueBill,
  IssuePageProps,
  SubIssueView
} from "./types"

const Header = styled.header`
  padding: 2rem 0 1.5rem;
`

const Lead = styled.p`
  max-width: 48rem;
  margin: 0.75rem 0 0;
  font-size: 1.125rem;
  line-height: 1.5;
  color: var(--maple-text-body);
`

/** How the page was put together, said once under the description. */
const How = styled.p`
  max-width: 48rem;
  margin: 0.75rem 0 0;
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--maple-text-body);
`

const Contents = styled.ul`
  list-style: none;
  margin: 0 0 1.5rem;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.5rem;
  font-size: 0.9375rem;
`

const Section = styled(Card)`
  margin-bottom: 1.5rem;
  /* Clear of a pinned navbar when reached from the list above. */
  scroll-margin-top: 5rem;
`

const SectionTitle = styled(CardTitle)`
  margin-bottom: 0.5rem;
`

const Line = styled.p`
  margin: 0.25rem 0 0;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-text-body);
`

const Groups = styled.ul`
  list-style: none;
  margin: 1.25rem 0 0;
  padding: 0;
`

const Group = styled.li`
  padding: 1rem 0;
  border-top: 1px solid var(--maple-surface-border);

  &:last-child {
    padding-bottom: 0;
  }
`

const GroupTitle = styled.h3`
  margin: 0;
  font-family: var(--maple-font-body);
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.4;
  color: var(--maple-text-strong);
`

const Bills = styled.ul`
  list-style: none;
  margin: 0.375rem 0 0;
  padding: 0;
  font-size: 0.875rem;
  line-height: 1.6;
  color: var(--maple-text-body);

  li + li {
    margin-top: 0.5rem;
  }
`

/** A bill's latest action, on its own line under the bill's counts. */
const Action = styled.span`
  display: block;
  color: var(--maple-text-muted);
`

/** A date the legislature gives without a zone, read in its own. */
const formatDate = (
  date: DateTime,
  language: string,
  format: Intl.DateTimeFormatOptions
) => (date.isValid ? date.setLocale(language).toLocaleString(format) : null)

function BillLine({ bill }: { bill: IssueBill }) {
  const { t, i18n } = useTranslation("issues")
  const { counts, latestAction } = bill
  const actionDate = latestAction?.date
    ? formatDate(
        DateTime.fromISO(latestAction.date, { zone: timeZone }),
        i18n.language,
        DateTime.DATE_MED
      )
    : null
  return (
    <li>
      <DottedInternal href={maple.bill(bill)}>
        {formatBillId(bill.id)}
      </DottedInternal>
      {": "}
      {!counts
        ? t("bill.not_on_maple")
        : counts.total === 0
        ? t("bill.no_testimony")
        : t("bill.testimony", {
            count: counts.total,
            endorse: counts.endorse,
            neutral: counts.neutral,
            oppose: counts.oppose
          })}
      {latestAction && (
        <Action>
          {actionDate
            ? t("bill.latest_action_dated", {
                date: actionDate,
                action: latestAction.action
              })
            : t("bill.latest_action", { action: latestAction.action })}
        </Action>
      )}
    </li>
  )
}

function GroupItem({ group }: { group: BillGroup }) {
  return (
    <Group>
      <GroupTitle>{group.title}</GroupTitle>
      <Bills>
        {group.bills.map(bill => (
          <BillLine key={bill.id} bill={bill} />
        ))}
      </Bills>
    </Group>
  )
}

function SubIssue({ subIssue }: { subIssue: SubIssueView }) {
  const { t, i18n } = useTranslation("issues")
  const { hearing, conferences, groups } = subIssue
  const titleId = `${subIssue.id}-title`
  const date = hearing?.startsAt
    ? formatDate(
        DateTime.fromMillis(hearing.startsAt, { zone: timeZone }),
        i18n.language,
        DateTime.DATE_FULL
      )
    : null
  const committee = hearing?.committeeName ?? null
  const name = subIssue.name ?? t("unnamed")

  return (
    <Section id={subIssue.id} aria-labelledby={titleId}>
      <SectionTitle id={titleId}>{name}</SectionTitle>
      {hearing ? (
        <>
          <Line>
            {committee && date
              ? t("heard.committee_date", { committee, date })
              : committee
              ? t("heard.committee", { committee })
              : date
              ? t("heard.date", { date })
              : t("heard.plain")}{" "}
            <DottedInternal href={maple.hearing(hearing)}>
              {t("heard.link")}
            </DottedInternal>
          </Line>
          <Line>
            {t("bill_count", { count: subIssue.billCount })}
            {" · "}
            {t("testimony_count", { count: subIssue.testimonyCount })}
          </Line>
        </>
      ) : (
        <Line>{t("no_hearing")}</Line>
      )}
      {conferences.map(c => (
        <Line key={c.id}>
          {t(isSitting(c) ? "conference.sitting" : "conference.closed")}{" "}
          <DottedInternal href={maple.conference(c)}>{c.name}</DottedInternal>
        </Line>
      ))}
      {groups.length > 0 && (
        <Groups>
          {groups.map(group => (
            <GroupItem key={group.bills[0].id} group={group} />
          ))}
        </Groups>
      )}
    </Section>
  )
}

/**
 * An issue's page: its name and description, then one section per sub-issue.
 * A sub-issue is a committee hearing, named for the hearing's topic, and its
 * bills are the hearing's agenda, so the page says where each group comes
 * from and links to the hearing.
 */
export function IssueDetails({ issue, subIssues }: IssuePageProps) {
  const { t } = useTranslation("issues")
  return (
    <PageColumn>
      <Header>
        <Eyebrow>{t("eyebrow", { court: issue.court })}</Eyebrow>
        <Title>{issue.name}</Title>
        <Lead>{issue.description}</Lead>
        <How>{t("how_grouped")}</How>
      </Header>
      {subIssues.length > 1 && (
        <nav aria-label={t("contents")}>
          <Contents>
            {subIssues.map(s => (
              <li key={s.id}>
                <DottedInternal href={`#${s.id}`}>
                  {s.name ?? t("unnamed")}
                </DottedInternal>
              </li>
            ))}
          </Contents>
        </nav>
      )}
      {subIssues.map(s => (
        <SubIssue key={s.id} subIssue={s} />
      ))}
    </PageColumn>
  )
}
