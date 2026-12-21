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
import { timeZone } from "../db/events"
import { formatBillId } from "../formatting"
import { Internal, maple } from "../links"
import { issueHref } from "./catalog"
import { splitTerms } from "./glossary"
import { HearingSearch } from "./HearingSearch"
import {
  About,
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
import { Stage, STAGES } from "./stage"
import type { TestimonyView } from "./testimony"
import type { ThreadLink } from "./threads"
import type { IssueBill } from "./types"

/** Where the page's two-column layouts begin. */
const WIDE = "(min-width: 62rem)"

const Back = styled.p`
  margin: 1.5rem 0 0.75rem;
  font-size: 0.9375rem;
`

/** The hearing at the head of the page: what it was and its threads on one
 * side, how to testify on the other. */
const Top = styled(Card)`
  display: grid;
  gap: 1.5rem;
  margin-bottom: 1.5rem;

  @media ${WIDE} {
    grid-template-columns: minmax(0, 2fr) minmax(16rem, 1fr);
  }
`

const Testify = styled.aside`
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
const Primary = styled(Internal)`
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

/** The hearing's threads by name, each a link to it on the page. */
const Chips = styled.ul`
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 1rem 0 0;
  padding: 0;

  a {
    display: inline-block;
    padding: 0.25rem 0.75rem;
    font-size: 0.875rem;
    color: var(--maple-text-strong);
    border: 1px solid var(--maple-surface-border);
    border-radius: var(--maple-radius-pill);
    text-decoration: none;
  }
  a:hover {
    border-color: var(--maple-text-muted);
  }
`

const Body = styled.div`
  display: grid;
  gap: 1.5rem;

  @media ${WIDE} {
    grid-template-columns: 15rem minmax(0, 1fr);
    align-items: start;
  }
`

/** The page's parts, beside them on a wide window and above them on a
 * narrow one. */
const Nav = styled.nav`
  padding: 0.75rem;
  background: var(--maple-surface-base);
  border: 1px solid var(--maple-surface-border);
  border-radius: var(--maple-radius-xl);

  @media ${WIDE} {
    position: sticky;
    top: 5rem;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  a {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.5rem;
    min-height: 44px;
    padding: 0.5rem 0.75rem;
    font-weight: 700;
    color: var(--maple-brand-primary);
    border-radius: var(--maple-radius-md);
    text-decoration: none;
  }
  a:hover {
    background: var(--maple-color-blue-subtle-bg);
  }
`

const Count = styled.span`
  min-width: 1.75rem;
  padding: 0 0.5rem;
  font-size: 0.8125rem;
  text-align: center;
  color: var(--maple-surface-base);
  background: var(--maple-brand-primary);
  border-radius: var(--maple-radius-pill);
`

/** A thread's row in the overview: its name, how far it got as dots, and
 * the same in words. */
const Row = styled.li`
  display: grid;
  gap: 0.375rem 1rem;
  padding: 0.75rem 0;
  border-top: 1px solid var(--maple-surface-border);
  font-size: 0.9375rem;
  line-height: 1.4;

  @media (min-width: 48rem) {
    grid-template-columns: minmax(0, 15rem) minmax(0, 1fr) minmax(0, 11rem);
    align-items: center;
  }
`

const Rows = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`

const Size = styled.span`
  display: block;
  font-size: 0.8125rem;
  color: var(--maple-text-muted);
`

const Reached = styled.span`
  font-weight: 700;
  color: var(--maple-text-strong);
`

/** The stages as a line of dots, filled as far as the thread got. The words
 * beside it say the same, so the dots are hidden from a screen reader. */
const Dots = styled.ol`
  list-style: none;
  display: grid;
  grid-template-columns: repeat(${STAGES.length}, 1fr);
  margin: 0;
  padding: 0;

  li {
    position: relative;
    height: 1.25rem;
  }
  li::before {
    content: "";
    position: absolute;
    top: 50%;
    right: 50%;
    width: 100%;
    height: 2px;
    margin-top: -1px;
    background: var(--maple-surface-border);
  }
  li:first-child::before {
    display: none;
  }
  li::after {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    width: 0.75rem;
    height: 0.75rem;
    margin: -0.375rem 0 0 -0.375rem;
    background: var(--maple-surface-base);
    border: 2px solid var(--maple-surface-border);
    border-radius: 50%;
  }
  li[data-reached="true"]::before {
    background: var(--maple-brand-primary);
  }
  li[data-reached="true"]::after {
    background: var(--maple-brand-primary);
    border-color: var(--maple-brand-primary);
  }
`

/** The stages' names over the dots, where there is room for them. */
const StageNames = styled.div`
  display: none;
  gap: 0 1rem;
  margin-top: 1rem;

  @media (min-width: 48rem) {
    display: grid;
    grid-template-columns: minmax(0, 15rem) minmax(0, 1fr) minmax(0, 11rem);
    align-items: end;
  }
  ol {
    list-style: none;
    display: grid;
    grid-template-columns: repeat(${STAGES.length}, 1fr);
    margin: 0;
    padding: 0 0 0.5rem;
    font-size: 0.6875rem;
    font-weight: 700;
    line-height: 1.2;
    text-align: center;
    text-transform: uppercase;
    color: var(--maple-text-muted);
  }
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

const Filed = styled.ul`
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

const Facts = styled.span`
  display: block;
  font-size: 0.875rem;
  color: var(--maple-text-muted);
`

/** A thread joins more than one bill number; a bill nothing joins is heard
 * on its own. */
const isJoined = (thread: ThreadView) =>
  thread.heard.length + thread.later.length > 1

/** A bill's title without the "An Act" every bill's begins with, for a
 * thread's name where room is short. */
export const shortTitle = (title: string) => {
  const rest = title.trim().replace(/^an act\s+/i, "")
  return rest.charAt(0).toUpperCase() + rest.slice(1)
}

const nameOf = (thread: ThreadView) =>
  thread.carriedBy.title
    ? shortTitle(thread.carriedBy.title)
    : formatBillId(thread.carriedBy.id)

const testifyHref = (bill: IssueBill) =>
  `/submit-testimony?billId=${bill.id}&court=${bill.court}`

/** How a thread ended where every bill heard was set aside and none moved:
 * the page then says that, not only that it was heard. */
function endOf(thread: ThreadView): "study" | "adverse" | null {
  if (thread.stage !== "hearing") return null
  for (const end of ["study", "adverse"] as const)
    if (thread.heard.every(bill => bill.outcome === end)) return end
  return null
}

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

function WriteLink({ bill }: { bill: IssueBill }) {
  const { t } = useTranslation("issues")
  return (
    <Line>
      <DottedInternal href={testifyHref(bill)}>
        {t("hearing.write", { bill: formatBillId(bill.id) })}
      </DottedInternal>
    </Line>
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
      <WriteLink bill={carriedBy} />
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

function StageRow({ thread }: { thread: ThreadView }) {
  const { t } = useTranslation("issues")
  const at = STAGES.indexOf(thread.stage)
  const end = endOf(thread)
  return (
    <Row>
      <span>
        <DottedInternal href={`#thread-${thread.id}`}>
          {nameOf(thread)}
        </DottedInternal>
        <Size>
          {t("hearing.thread_bills", { count: thread.heard.length })}
          {thread.later.length > 0 &&
            ` ${t("hearing.thread_later", { count: thread.later.length })}`}
        </Size>
      </span>
      <Dots aria-hidden="true">
        {STAGES.map((stage, i) => (
          <li key={stage} data-reached={i <= at} />
        ))}
      </Dots>
      <Reached>{t(`hearing.status.${end ?? thread.stage}`)}</Reached>
    </Row>
  )
}

/** The overview lists a thread of connected bills, and a bill heard on its
 * own once a committee has reported it. */
const inOverview = (thread: ThreadView) =>
  isJoined(thread) || STAGES.indexOf(thread.stage) >= STAGES.indexOf("reported")

function Overview({ threads }: { threads: ThreadView[] }) {
  const { t } = useTranslation("issues")
  const shown = threads.filter(inOverview)
  const rest = threads.length - shown.length
  return (
    <Section id="overview" aria-labelledby="overview-title">
      <SectionTitle id="overview-title">
        {t("hearing.overview.title")}
      </SectionTitle>
      <Line>{t("hearing.overview.lead")}</Line>
      <About>
        <summary>{t("hearing.about.summary")}</summary>
        <p>{t("hearing.about.threads")}</p>
        <p>{t("hearing.about.record")}</p>
        <p>{t("hearing.about.limits")}</p>
        <p>{t("hearing.about.stages")}</p>
      </About>
      {shown.length > 0 && (
        <>
          <StageNames aria-hidden="true">
            <span />
            <ol>
              {STAGES.map((stage: Stage) => (
                <li key={stage}>{t(`hearing.stage.${stage}`)}</li>
              ))}
            </ol>
            <span />
          </StageNames>
          <Rows aria-label={t("hearing.overview.title")}>
            {shown.map(thread => (
              <StageRow key={thread.id} thread={thread} />
            ))}
          </Rows>
        </>
      )}
      {rest > 0 && <Line>{t("hearing.overview.rest", { count: rest })}</Line>}
    </Section>
  )
}

function Entry({ entry }: { entry: TestimonyView }) {
  const { t, i18n } = useTranslation("issues")
  const date = formatDate(
    DateTime.fromMillis(entry.publishedAt, { zone: timeZone }),
    i18n.language,
    DateTime.DATE_MED
  )
  return (
    <li>
      <strong>{entry.author}</strong>
      <Facts>
        {[
          t(`hearing.testimony.position.${entry.position}`),
          t("hearing.testimony.filed_on", {
            bills: entry.bills.map(formatBillId).join(", ")
          }),
          date
        ]
          .filter(Boolean)
          .join(" · ")}
      </Facts>
      <p>{entry.excerpt}</p>
      <DottedInternal href={maple.testimony({ publishedId: entry.id })}>
        {t("hearing.testimony.read")}
      </DottedInternal>
    </li>
  )
}

function Testimony({
  threads,
  listed
}: {
  threads: ThreadView[]
  listed: boolean
}) {
  const { t } = useTranslation("issues")
  const withSome = threads.filter(thread => thread.testimony.length > 0)
  return (
    <Section id="testimony" aria-labelledby="testimony-title">
      <SectionTitle id="testimony-title">
        {t("hearing.testimony.title")}
      </SectionTitle>
      {!listed ? (
        <Line>{t("hearing.testimony.unread")}</Line>
      ) : withSome.length === 0 ? (
        <Line>{t("hearing.testimony.none")}</Line>
      ) : (
        <>
          <Line>{t("hearing.testimony.lead")}</Line>
          <Groups>
            {withSome.map(thread => (
              <Group key={thread.id}>
                <GroupTitle>{nameOf(thread)}</GroupTitle>
                <Filed>
                  {thread.testimony.map(entry => (
                    <Entry key={entry.id} entry={entry} />
                  ))}
                </Filed>
              </Group>
            ))}
          </Groups>
        </>
      )}
    </Section>
  )
}

/**
 * A hearing's page under an issue: a sub-issue. At its head, what the
 * committee heard and how to testify. Then how far each thread got, the
 * threads and the bills heard on their own, the testimony filed on any of a
 * thread's bill numbers, and the hearing's record. A thread is the bills the
 * legislature's record ties together (threads.ts).
 */
export function HearingThreads({
  issue,
  hearing,
  name,
  threads,
  billCount,
  testimonyListed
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
  const joined = threads.filter(isJoined)
  const alone = threads.filter(thread => !isJoined(thread))
  const aloneSeen = new Set<string>()
  const voices = threads.reduce((n, thread) => n + thread.testimony.length, 0)
  const parts: [string, number | null][] = [
    ["overview", null],
    ["threads", billCount],
    ["testimony", testimonyListed ? voices : null],
    ["record", null]
  ]
  return (
    <PageColumn>
      <Back>
        <DottedInternal href={issueHref(issue.court, issue.id)}>
          {t("hearing.back", { issue: issueName })}
        </DottedInternal>
      </Back>
      <Top as="header">
        <div>
          <Eyebrow>{t("hearing.eyebrow", { court: issue.court })}</Eyebrow>
          <Title>{name ?? t("catalog.unnamed")}</Title>
          <Line>
            {[
              hearing.committeeName,
              date,
              t("bill_count", { count: billCount })
            ]
              .filter(Boolean)
              .join(" · ")}
          </Line>
          {joined.length > 0 && (
            <Chips aria-label={t("hearing.chips")}>
              {joined.map(thread => (
                <li key={thread.id}>
                  <Internal href={`#thread-${thread.id}`}>
                    {nameOf(thread)}
                  </Internal>
                </li>
              ))}
            </Chips>
          )}
        </div>
        <Testify aria-labelledby="testify-title">
          <h2 id="testify-title">{t("hearing.your.title")}</h2>
          {t("hearing.your.body")}
          <div>
            <Primary href="#threads">{t("hearing.your.button")}</Primary>
          </div>
        </Testify>
      </Top>
      <Body>
        <Nav aria-label={t("contents")}>
          <ul>
            {parts.map(([part, count]) => (
              <li key={part}>
                <Internal href={`#${part}`}>
                  {t(`hearing.nav.${part}`)}
                  {count !== null && <Count>{count}</Count>}
                </Internal>
              </li>
            ))}
          </ul>
        </Nav>
        <div>
          <Overview threads={threads} />
          <Section id="threads" aria-labelledby="threads-title">
            <SectionTitle id="threads-title">
              {t("hearing.nav.threads")}
            </SectionTitle>
            {joined.length > 0 && (
              <>
                <Line>{t("hearing.joined_lead")}</Line>
                <Groups aria-label={t("hearing.joined_title")}>
                  {joined.map(thread => (
                    <Thread key={thread.id} thread={thread} />
                  ))}
                </Groups>
              </>
            )}
            {alone.length > 0 && (
              <>
                <Part as="h3">{t("hearing.alone_title")}</Part>
                <Line>{t("hearing.alone_lead")}</Line>
                <Groups aria-label={t("hearing.alone_title")}>
                  {alone.map(thread => (
                    <Group key={thread.id} id={`thread-${thread.id}`}>
                      <GroupTitle>{thread.heard[0].title}</GroupTitle>
                      <BillList bills={thread.heard} seen={aloneSeen} />
                      <WriteLink bill={thread.heard[0]} />
                    </Group>
                  ))}
                </Groups>
              </>
            )}
          </Section>
          <Testimony threads={threads} listed={testimonyListed} />
          <Section id="record" aria-labelledby="record-title">
            <SectionTitle id="record-title">
              {t("hearing.nav.record")}
            </SectionTitle>
            <Line>
              {t("hearing.record.lead")}{" "}
              <DottedInternal href={maple.hearing(hearing)}>
                {t("heard.link")}
              </DottedInternal>
            </Line>
            <HearingSearch hearing={hearing} inputId="hearing-said" />
          </Section>
        </div>
      </Body>
    </PageColumn>
  )
}
