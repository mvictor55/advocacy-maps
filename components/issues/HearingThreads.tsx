import { DateTime } from "luxon"
import { useTranslation } from "next-i18next"
import styled from "styled-components"
import {
  Card,
  DottedInternal,
  Eyebrow,
  PageColumn,
  Title
} from "../conference/styles"
import { usesSubIssues } from "../../functions/src/shared"
import { timeZone } from "../db/events"
import { useFlags } from "../featureFlags"
import { formatBillId } from "../formatting"
import { isIssue, issueOf } from "../getStarted/issues"
import { Internal, maple } from "../links"
import { SentBy } from "../testimony/SentBy"
import { threadHref } from "./catalog"
import { FollowHearing } from "./FollowHearing"
import { splitTerms } from "./glossary"
import { Beside, HearingMenu, MENU_BESIDE, useHearingName } from "./HearingMenu"
import { namesOfHearing } from "./hearingNames"
import { HearingSearch } from "./HearingSearch"
import { HowMade } from "./HowMade"
import {
  BillLine,
  Bills,
  formatDate,
  Group,
  Groups,
  GroupTitle,
  Line,
  Section,
  SectionTitle
} from "./IssueDetails"
import type { HearingPageProps, ThreadView } from "./loadHearing"
import { ProposalList } from "./ProposalList"
import { SessionNote } from "./SessionNote"
import { sessionOver } from "./session"
import { goesOnAs, subIssueHref } from "./subIssues"
import { shortTitle } from "./shortTitle"
import { foldLetters, LetterSent, TestimonyView } from "./testimony"
import type { ThreadLink } from "./threads"
import { Trail } from "./Trail"
import type { IssueBill } from "./types"

/** Where the page's two-column layouts begin. */
const WIDE = MENU_BESIDE

/** The hearing at the head of the page: what it was and its threads on one
 * side, how to testify on the other. */
export const Top = styled(Card)`
  display: grid;
  gap: 1.5rem;
  margin-bottom: 1.5rem;

  @media ${WIDE} {
    grid-template-columns: minmax(0, 2fr) minmax(16rem, 1fr);
  }
`

export const Testify = styled.aside`
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-text-body);

  h2 {
    margin: 0 0 0.5rem;
    font-family: var(--maple-font-heading);
    font-size: 1.25rem;
    font-weight: 600;
    color: var(--maple-text-strong);
  }
  @media ${WIDE} {
    padding-left: 1.5rem;
    border-left: 1px solid var(--maple-surface-border);
  }
`

/** The page's one filled button. */
export const Primary = styled(Internal)`
  display: inline-block;
  margin-top: 0.75rem;
  padding: 0.625rem 1rem;
  font-weight: 700;
  color: var(--maple-surface-base);
  background: var(--maple-brand-primary);
  border-radius: var(--maple-radius-md);
  text-decoration: none;

  &:hover {
    color: var(--maple-surface-base);
    background: var(--maple-brand-primary-strong);
  }
  &:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }
`

/** The name of a part of a thread: the bills heard, the later numbers. */
export const Part = styled.h4`
  margin: 0.75rem 0 0;
  font-family: var(--maple-font-body);
  font-size: 0.8125rem;
  font-weight: 700;
  color: var(--maple-text-muted);
`

export const Filed = styled.ul`
  list-style: none;
  margin: 0.5rem 0 0;
  padding: 0;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-text-body);

  li + li {
    margin-top: 1rem;
  }
  p {
    margin: 0.25rem 0;
  }
`

export const Facts = styled.span`
  display: block;
  font-size: 0.875rem;
  color: var(--maple-text-muted);
`

export const nameOf = (thread: Pick<ThreadView, "carriedBy">) =>
  thread.carriedBy.title
    ? shortTitle(thread.carriedBy.title)
    : formatBillId(thread.carriedBy.id)

export const testifyHref = (bill: Pick<IssueBill, "id" | "court">) =>
  `/submit-testimony?billId=${bill.id}&court=${bill.court}`

export function BillList({
  bills,
  seen
}: {
  bills: IssueBill[]
  seen: Set<string>
}) {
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

export function LinkLine({ link }: { link: ThreadLink }) {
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

/** What an entry says of a filing: the bills it was on and when. */
function useFiledOn() {
  const { t, i18n } = useTranslation("issues")
  return ({
    bills,
    publishedAt
  }: Pick<TestimonyView, "bills" | "publishedAt">) =>
    [
      t("hearing.testimony.filed_on", {
        bills: bills.map(formatBillId).join(", ")
      }),
      formatDate(
        DateTime.fromMillis(publishedAt, { zone: timeZone }),
        i18n.language,
        DateTime.DATE_MED
      )
    ].filter(Boolean)
}

export function Entry({
  entry,
  sent
}: {
  entry: TestimonyView
  /** Who sent it, where it is a form letter and shown once. */
  sent?: LetterSent | null
}) {
  const { t } = useTranslation("issues")
  const filedOn = useFiledOn()
  return (
    <li>
      <strong>{entry.author}</strong>
      <Facts>
        {[
          t(`hearing.testimony.position.${entry.position}`),
          ...filedOn(entry)
        ].join(" · ")}
      </Facts>
      {sent && (
        <SentBy
          senders={sent.entries}
          sentBy={sent.sentBy}
          atLeast={sent.atLeast}
        >
          {sender => (
            <>
              <strong>{sender.author}</strong>
              <Facts>{filedOn(sender).join(" · ")}</Facts>
              <DottedInternal
                href={maple.testimony({ publishedId: sender.id })}
              >
                {t("hearing.testimony.read")}
              </DottedInternal>
            </>
          )}
        </SentBy>
      )}
      <p>{entry.excerpt}</p>
      <DottedInternal href={maple.testimony({ publishedId: entry.id })}>
        {t("hearing.testimony.read")}
      </DottedInternal>
    </li>
  )
}

/** A list of testimony. With `formLetterGroups` on, a letter several people
 * sent is in it once, and says how many sent it. */
export function Entries({ entries }: { entries: TestimonyView[] }) {
  const { formLetterGroups } = useFlags()
  return (
    <Filed>
      {(formLetterGroups
        ? foldLetters(entries)
        : entries.map(entry => ({ entry, sent: null }))
      ).map(({ entry, sent }) => (
        <Entry key={entry.id} entry={entry} sent={sent} />
      ))}
    </Filed>
  )
}

/** The testimony on MAPLE for what the hearing heard. A hearing with none
 * says so in the box at its head, not in a section of its own. */
function Testimony({
  voices,
  listed,
  hrefOf
}: {
  voices: HearingPageProps["voices"]
  listed: boolean
  hrefOf: (id: string) => string
}) {
  const { t } = useTranslation("issues")
  if (listed && voices.length === 0) return null
  return (
    <Section
      id="testimony"
      aria-labelledby="testimony-title"
      className="mt-4 mb-0"
    >
      <SectionTitle id="testimony-title">
        {t("hearing.testimony.title")}
      </SectionTitle>
      {!listed ? (
        <Line>{t("hearing.testimony.unread")}</Line>
      ) : (
        <Groups>
          {voices.map(({ id, title, testimony }) => (
            <Group key={id}>
              <GroupTitle>
                <DottedInternal href={hrefOf(id)}>
                  {title ? shortTitle(title) : formatBillId(id)}
                </DottedInternal>
              </GroupTitle>
              <Entries entries={testimony} />
            </Group>
          ))}
        </Groups>
      )}
    </Section>
  )
}

/**
 * A hearing's page under an issue: the issue's page (IssueCatalog.tsx),
 * narrowed to what one committee heard on one day. The same menu, the same
 * list with the same filters, and at its head what the hearing was and how
 * to have a say. Under the list, the testimony on MAPLE and a search of what
 * was said, where there is either.
 */
export function HearingThreads({
  issue,
  hearing,
  name,
  menu,
  proposals,
  voices,
  billCount,
  testimonyListed
}: HearingPageProps) {
  const { t, i18n } = useTranslation("issues")
  const titleOf = useHearingName()
  // Named as the menu beside the list names it.
  const named = namesOfHearing({ id: hearing.eventId, label: name })
  const over = sessionOver(issue.court)
  // Where the hearing's subject goes on, once sub-issues are a standing list.
  const next = goesOnAs(issue.court + 1, hearing.eventId)
  const issueName = issue.name ?? t(`catalog.issues.${issue.id}`)
  const date = hearing.startsAt
    ? formatDate(
        DateTime.fromMillis(hearing.startsAt, { zone: timeZone }),
        i18n.language,
        DateTime.DATE_FULL
      )
    : null
  const hrefOf = (id: string) =>
    threadHref(issue.court, issue.id, hearing.eventId, id)
  const list = (
    <div>
      {proposals.length > 0 ? (
        <ProposalList
          court={issue.court}
          issueKey={issue.id}
          proposals={proposals}
        />
      ) : (
        <Line>{t("hearing.no_bills")}</Line>
      )}
      <Testimony voices={voices} listed={testimonyListed} hrefOf={hrefOf} />
      {hearing.transcripts.length > 0 && (
        <Section id="said" aria-labelledby="said-title" className="mt-4 mb-0">
          <SectionTitle id="said-title">{t("hearing.said")}</SectionTitle>
          <HearingSearch hearing={hearing} inputId="hearing-said" />
        </Section>
      )}
      <HowMade />
    </div>
  )
  return (
    <PageColumn>
      <Trail
        court={issue.court}
        topic={isIssue(issue.id) ? issueOf(issue.id).topic : null}
        issue={{ id: issue.id, name: issueName }}
      />
      <Top as="header">
        <div>
          <Eyebrow>{t("hearing.eyebrow", { issue: issueName })}</Eyebrow>
          <Title>{named.name ?? titleOf(name, hearing.startsAt)}</Title>
          <Line>
            {[
              named.title,
              hearing.committeeName,
              date,
              t("bill_count", { count: billCount })
            ]
              .filter(Boolean)
              .join(" · ")}
          </Line>
          <Line>
            <DottedInternal href={maple.hearing(hearing)}>
              {t(
                hearing.transcripts.length > 0 ? "hearing.watch" : "heard.link"
              )}
            </DottedInternal>
          </Line>
        </div>
        <Testify aria-labelledby="testify-title">
          <h2 id="testify-title">{t("hearing.your.title")}</h2>
          {over
            ? t("hearing.your.over")
            : usesSubIssues(issue.court)
            ? t("hearing.your.open")
            : t("hearing.your.body")}
          {proposals.length > 0 && !usesSubIssues(issue.court) && (
            <FollowHearing
              ended={over}
              heardCount={billCount}
              also={
                next ? t("hearing.goes_on", { name: next.name }) : undefined
              }
              hearing={{
                court: issue.court,
                issueId: issue.id,
                hearingId: hearing.eventId,
                name: titleOf(name, hearing.startsAt),
                startsAt: hearing.startsAt,
                billIds: Array.from(new Set(proposals.flatMap(p => p.numbers)))
              }}
            />
          )}
        </Testify>
      </Top>
      <SessionNote
        court={issue.court}
        hrefOf={next ? other => subIssueHref(other, next) : undefined}
      />
      {menu.length > 0 ? (
        <Beside>
          <HearingMenu
            court={issue.court}
            issueKey={issue.id}
            hearings={menu}
            current={hearing.eventId}
          />
          {list}
        </Beside>
      ) : (
        list
      )}
    </PageColumn>
  )
}
