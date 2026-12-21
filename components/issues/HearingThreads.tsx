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
import { maple } from "../links"
import { issueHref } from "./catalog"
import { splitTerms } from "./glossary"
import { HearingSearch } from "./HearingSearch"
import {
  About,
  BillLine,
  Bills,
  formatDate,
  Glance,
  Group,
  Groups,
  GroupTitle,
  Header,
  Lead,
  Line,
  Section,
  SectionTitle
} from "./IssueDetails"
import type { HearingPageProps, ThreadView } from "./loadHearing"
import type { ThreadLink } from "./threads"
import type { IssueBill } from "./types"

const Back = styled.p`
  margin: 0 0 0.5rem;
  font-size: 0.9375rem;
`

/** The name of a part of a thread: the bills heard, the later numbers. */
const Part = styled.h4`
  margin: 0.75rem 0 0;
  font-family: var(--maple-font-body);
  font-size: 0.8125rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: var(--maple-text-muted);
`

/** What joins a thread's bills, folded away under them. */
const Why = styled.details`
  margin: 0.75rem 0 0;
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--maple-text-body);

  summary {
    font-weight: 600;
    color: var(--maple-brand-primary);
    cursor: pointer;
  }
  ul {
    margin: 0.375rem 0 0;
    padding-left: 1.25rem;
  }
`

/** A thread joins more than one bill number; a bill nothing joins is heard
 * on its own. */
const isJoined = (thread: ThreadView) =>
  thread.heard.length + thread.later.length > 1

function BillList({ bills, seen }: { bills: IssueBill[]; seen: Set<string> }) {
  return (
    <Bills>
      {bills.map(bill => (
        <BillLine
          key={bill.id}
          bill={bill}
          action={
            bill.latestAction ? splitTerms(bill.latestAction.action, seen) : []
          }
        />
      ))}
    </Bills>
  )
}

function LinkLine({ link }: { link: ThreadLink }) {
  const { t } = useTranslation("issues")
  return (
    <li>
      {link.kind === "title"
        ? t("hearing.why_title", {
            from: formatBillId(link.from),
            to: formatBillId(link.to)
          })
        : t("hearing.why_lineage", {
            from: formatBillId(link.from),
            action: link.action
          })}
    </li>
  )
}

function Thread({ thread }: { thread: ThreadView }) {
  const { t } = useTranslation("issues")
  // Each term is explained once in a thread.
  const seen = new Set<string>()
  const { carriedBy, heard, later, links } = thread
  return (
    <Group id={`thread-${thread.id}`}>
      <GroupTitle>{carriedBy.title || formatBillId(carriedBy.id)}</GroupTitle>
      <Line>
        {t("hearing.thread_bills", { count: heard.length })}
        {later.length > 0 &&
          ` ${t("hearing.thread_later", { count: later.length })}`}{" "}
        <DottedInternal href={maple.bill(carriedBy)}>
          {t("hearing.carried_by", { bill: formatBillId(carriedBy.id) })}
        </DottedInternal>
      </Line>
      <Part>{t("hearing.heard_here")}</Part>
      <BillList bills={heard} seen={seen} />
      {later.length > 0 && (
        <>
          <Part>{t("hearing.later_numbers")}</Part>
          <BillList bills={later} seen={seen} />
        </>
      )}
      <Why>
        <summary>{t("hearing.why")}</summary>
        <ul>
          {links.map((link, i) => (
            <LinkLine key={i} link={link} />
          ))}
        </ul>
      </Why>
    </Group>
  )
}

/**
 * A hearing's page under an issue: what the committee heard that day, with
 * the bills the legislature's record ties together shown as threads and each
 * thread followed to the bill number that carries it now. Bills nothing on
 * record joins to another are listed on their own.
 */
export function HearingThreads({
  issue,
  hearing,
  name,
  threads,
  billCount,
  testimonyCount
}: HearingPageProps) {
  const { t, i18n } = useTranslation("issues")
  const issueName = issue.name ?? t(`catalog.issues.${issue.id}`)
  const date = hearing.startsAt
    ? formatDate(
        DateTime.fromMillis(hearing.startsAt, { zone: timeZone }),
        i18n.language,
        DateTime.DATE_FULL
      )
    : null
  const committee = hearing.committeeName
  const joined = threads.filter(isJoined)
  const alone = threads.filter(thread => !isJoined(thread))
  const aloneSeen = new Set<string>()
  return (
    <PageColumn>
      <Header>
        <Back>
          <DottedInternal href={issueHref(issue.court, issue.id)}>
            {t("hearing.back", { issue: issueName })}
          </DottedInternal>
        </Back>
        <Eyebrow>{t("hearing.eyebrow", { court: issue.court })}</Eyebrow>
        <Title>{name ?? t("catalog.unnamed")}</Title>
        <Lead>
          {committee && date
            ? t("hearing.held.committee_date", { committee, date })
            : committee
            ? t("hearing.held.committee", { committee })
            : date
            ? t("hearing.held.date", { date })
            : t("hearing.held.plain")}{" "}
          <DottedInternal href={maple.hearing(hearing)}>
            {t("heard.link")}
          </DottedInternal>
        </Lead>
        <Glance aria-label={t("hearing.glance")}>
          <li>{t("bill_count", { count: billCount })}</li>
          <li>{t("hearing.joined_count", { count: joined.length })}</li>
          {alone.length > 0 && (
            <li>{t("hearing.alone_count", { count: alone.length })}</li>
          )}
          {testimonyCount > 0 && (
            <li>{t("testimony_count", { count: testimonyCount })}</li>
          )}
        </Glance>
        <About>
          <summary>{t("hearing.about.summary")}</summary>
          <p>{t("hearing.about.threads")}</p>
          <p>{t("hearing.about.record")}</p>
          <p>{t("hearing.about.limits")}</p>
          <p>{t("about.standing")}</p>
        </About>
      </Header>
      <HearingSearch hearing={hearing} inputId="hearing-said" />
      {joined.length > 0 && (
        <Section aria-labelledby="threads-title">
          <SectionTitle id="threads-title">
            {t("hearing.joined_title")}
          </SectionTitle>
          <Line>{t("hearing.joined_lead")}</Line>
          <Groups>
            {joined.map(thread => (
              <Thread key={thread.id} thread={thread} />
            ))}
          </Groups>
        </Section>
      )}
      {alone.length > 0 && (
        <Section aria-labelledby="alone-title">
          <SectionTitle id="alone-title">
            {t("hearing.alone_title")}
          </SectionTitle>
          <Line>{t("hearing.alone_lead")}</Line>
          <Groups>
            {alone.map(thread => (
              <Group key={thread.id} id={`thread-${thread.id}`}>
                <GroupTitle>{thread.heard[0].title}</GroupTitle>
                <BillList bills={thread.heard} seen={aloneSeen} />
              </Group>
            ))}
          </Groups>
        </Section>
      )}
    </PageColumn>
  )
}
