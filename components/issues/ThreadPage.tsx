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
import { isIssue, issueOf } from "../getStarted/issues"
import { External, Internal, maple } from "../links"
import { compareHref, hearingHref, threadHref } from "./catalog"
import { useFlags } from "../featureFlags"
import { FollowThread } from "./FollowThread"
import { splitTerms } from "./glossary"
import { HearingSearch } from "./HearingSearch"
import {
  BillList,
  Dots,
  endOf,
  Entry,
  Filed,
  LinkLine,
  nameOf,
  Part,
  Primary,
  Reached,
  shortTitle,
  Testify,
  testifyHref,
  Top,
  Why
} from "./HearingThreads"
import {
  ConferenceCallout,
  formatDate,
  Line,
  Section,
  SectionTitle
} from "./IssueDetails"
import type { JourneyStep } from "./journey"
import { LineagePicture } from "./LineagePicture"
import type { ThreadPageProps } from "./loadThread"
import type { NamedMember, ThreadReport } from "./reports"
import { STAGES } from "./stage"
import { Term } from "./Term"
import { ThreadLobbying } from "./ThreadLobbying"
import { ThreadSynthesis } from "./ThreadSynthesis"
import { Trail } from "./Trail"
import type { ThreadVote } from "./votes"

/** How far the thread got, in words and as the dots the sub-issue's page
 * draws for it. */
const Standing = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
  margin: 0.75rem 0 0;
  font-size: 1.0625rem;

  ol {
    flex: 0 0 11rem;
  }
`

/** The page's parts, each a link of a size to tap. */
const Jump = styled.nav`
  margin: 1rem 0 1.5rem;

  ul {
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
  }
  a {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    min-height: 2.75rem;
    padding: 0 0.875rem;
    font-size: 0.9375rem;
    font-weight: 700;
    color: var(--maple-brand-primary);
    background: var(--maple-surface-base);
    border: 1px solid var(--maple-surface-border);
    border-radius: var(--maple-radius-pill);
    text-decoration: none;
  }
  a:hover {
    border-color: var(--maple-text-muted);
  }
  a span {
    font-weight: 400;
    color: var(--maple-text-muted);
  }
`

const Summary = styled.p`
  max-width: 44rem;
  margin: 0.5rem 0 0;
  font-size: 1rem;
  line-height: 1.6;
  color: var(--maple-text-strong);
  white-space: pre-line;
`

const Small = styled.p`
  max-width: 44rem;
  margin: 0.5rem 0 0;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: var(--maple-text-muted);
`

/** The thread's record in date order: a rule down the side, a mark at each
 * step. A step that passed a vote or made law has a filled mark. */
const Steps = styled.ol`
  list-style: none;
  margin: 1.25rem 0 0;
  padding: 0;

  > li {
    position: relative;
    padding: 0 0 1.25rem 1.5rem;
    font-size: 0.9375rem;
    line-height: 1.5;
    color: var(--maple-text-body);
  }
  > li::before {
    content: "";
    position: absolute;
    top: 0.5rem;
    bottom: -0.5rem;
    left: 0.3125rem;
    width: 2px;
    background: var(--maple-surface-border);
  }
  > li:last-child {
    padding-bottom: 0;
  }
  > li:last-child::before {
    display: none;
  }
  > li::after {
    content: "";
    position: absolute;
    top: 0.3125rem;
    left: 0;
    width: 0.75rem;
    height: 0.75rem;
    background: var(--maple-surface-base);
    border: 2px solid var(--maple-text-muted);
    border-radius: 50%;
  }
  > li[data-weight="vote"]::after {
    background: var(--maple-brand-primary);
    border-color: var(--maple-brand-primary);
  }

  @media (min-width: 48rem) {
    > li {
      display: grid;
      grid-template-columns: 7.5rem minmax(0, 1fr);
      column-gap: 1rem;
    }
  }
`

/** A step's bills, and the hearing's link: each of a size to tap. */
const Refs = styled.span`
  display: block;

  a {
    display: inline-block;
    padding: 0.25rem 0;
  }
`

const When = styled.span`
  display: block;
  font-size: 0.875rem;
  color: var(--maple-text-muted);
`

const What = styled.strong`
  color: var(--maple-text-strong);
`

const Words = styled.span`
  display: block;
  font-size: 0.875rem;
  color: var(--maple-text-muted);
`

const VoteList = styled.ul`
  list-style: none;
  margin: 0.75rem 0 0;
  padding: 0;

  li {
    padding: 0.75rem 0;
    border-top: 1px solid var(--maple-surface-border);
    font-size: 0.9375rem;
    line-height: 1.5;
    color: var(--maple-text-body);
  }
  li:last-child {
    padding-bottom: 0;
  }
`

/** A vote's yeas as a share of the votes cast. The count beside it says the
 * same, so it is hidden from a screen reader. */
const Split = styled.span<{ $share: number }>`
  display: block;
  width: min(100%, 14rem);
  height: 0.375rem;
  margin: 0.375rem 0;
  background: var(--maple-surface-border);
  border-radius: var(--maple-radius-pill);

  &::before {
    content: "";
    display: block;
    width: ${p => (p.$share * 100).toFixed(1)}%;
    height: 100%;
    background: var(--maple-brand-primary);
    border-radius: inherit;
  }
`

const Fold = styled.details`
  margin: 1rem 0 0;

  summary {
    min-height: 2.75rem;
    display: flex;
    align-items: center;
    font-size: 0.9375rem;
    font-weight: 600;
    color: var(--maple-brand-primary);
    cursor: pointer;
  }
`

const Others = styled.ul`
  list-style: none;
  margin: 0.75rem 0 0;
  padding: 0;

  li {
    position: relative;
    padding: 0.625rem 0;
    border-top: 1px solid var(--maple-surface-border);
    font-size: 0.9375rem;
    line-height: 1.4;
  }
  /* The whole row opens its page, so there is a target of a size to tap. */
  li > a::after {
    content: "";
    position: absolute;
    inset: 0;
  }
  li span {
    display: block;
    font-size: 0.8125rem;
    color: var(--maple-text-muted);
  }
`

/** The steps a chamber voted on or that made law, marked as such. */
const VOTED = new Set(["passed", "enacted", "conferenceReport", "law"])

/** The kinds whose words name the chamber that acted. */
const BY_CHAMBER = new Set([
  "passed",
  "enacted",
  "conference",
  "conferenceReport"
])

const billList = (ids: string[]) => ids.map(formatBillId).join(", ")

function Step({
  step,
  court,
  hearingLink,
  seen
}: {
  step: JourneyStep
  court: number
  hearingLink: string
  seen: Set<string>
}) {
  const { t, i18n } = useTranslation("issues")
  const date = step.date
    ? formatDate(DateTime.fromISO(step.date), i18n.language, DateTime.DATE_MED)
    : null
  const kind =
    BY_CHAMBER.has(step.kind) && step.branch
      ? t(`thread.kind.${step.kind}`, {
          chamber: t(`thread.chamber.${step.branch}`)
        })
      : t(`thread.kind.${step.kind}_plain`)
  return (
    <li data-weight={VOTED.has(step.kind) ? "vote" : undefined}>
      <When>{date ?? t("thread.step.undated")}</When>
      <div>
        <What>{kind}</What>
        {step.tally && ` ${t("thread.step.tally", step.tally)}`}
        <Refs>
          {step.bills.map((id, i) => (
            <span key={id}>
              {i > 0 && ", "}
              <DottedInternal href={maple.bill({ court, id })}>
                {formatBillId(id)}
              </DottedInternal>
            </span>
          ))}
          {step.names.length > 0 &&
            (step.kind === "study" ? (
              <>
                {" "}
                {t("thread.step.order")}{" "}
                {step.names.map((id, i) => (
                  <span key={id}>
                    {i > 0 && ", "}
                    <DottedInternal href={maple.bill({ court, id })}>
                      {formatBillId(id)}
                    </DottedInternal>
                  </span>
                ))}
              </>
            ) : (
              ` ${t("thread.step.with", { bills: billList(step.names) })}`
            ))}
        </Refs>
        {step.action ? (
          <Words>
            “
            {splitTerms(step.action, seen).map((part, i) =>
              part.term ? (
                <Term
                  key={i}
                  id={`step-${step.date}-${step.bills[0]}-${part.term}`}
                  name={t(`glossary.${part.term}.term`)}
                  definition={t(`glossary.${part.term}.def`)}
                >
                  {part.text}
                </Term>
              ) : (
                part.text
              )
            )}
            ”
          </Words>
        ) : (
          <Refs>
            <DottedInternal href={hearingLink}>
              {t("heard.link")}
            </DottedInternal>
          </Refs>
        )}
      </div>
    </li>
  )
}

function Vote({ vote }: { vote: ThreadVote }) {
  const { t, i18n } = useTranslation("issues")
  const date = vote.date
    ? formatDate(DateTime.fromISO(vote.date), i18n.language, DateTime.DATE_MED)
    : null
  const cast = vote.yeas + vote.nays
  return (
    <li>
      <What>
        {t("thread.votes.line", {
          chamber: t(`thread.chamber.${vote.branch}`),
          question: vote.question
        })}
      </What>
      <Split $share={cast > 0 ? vote.yeas / cast : 0} aria-hidden="true" />
      {t("thread.votes.tally", { yeas: vote.yeas, nays: vote.nays })}
      <Words as="span">
        {[date, formatBillId(vote.bill)].filter(Boolean).join(" · ")}
        {vote.url && (
          <>
            {" · "}
            <External href={vote.url}>
              {t("thread.votes.roll_call", { number: vote.number })}
            </External>
          </>
        )}
      </Words>
    </li>
  )
}

const SIDES = [
  "favorable",
  "adverse",
  "reserveRight",
  "noVoteRecorded"
] as const

const memberList = (members: NamedMember[]) =>
  members.map(m => m.name ?? m.code).join(", ")

/** A committee's report on one of the thread's bills, and how its members
 * voted on it where the record says. */
function Report({ report }: { report: ThreadReport }) {
  const { t, i18n } = useTranslation("issues")
  const committee =
    report.committee.name ??
    t("thread.reports.unnamed", { code: report.committee.code ?? "" })
  return (
    <li>
      <What>
        {t("thread.reports.line", { committee, action: report.action })}
      </What>
      <Words as="span">{formatBillId(report.bill)}</Words>
      {report.votes.length === 0 ? (
        <Words as="span">{t("thread.reports.no_vote")}</Words>
      ) : (
        report.votes.map((vote, i) => {
          const cast = vote.favorable.length + vote.adverse.length
          return (
            <div key={i} className="mt-2">
              {vote.question && <Words as="span">“{vote.question}”</Words>}
              <Split
                $share={cast > 0 ? vote.favorable.length / cast : 0}
                aria-hidden="true"
              />
              {t("thread.reports.tally", {
                favorable: vote.favorable.length,
                adverse: vote.adverse.length,
                reserveRight: vote.reserveRight.length,
                noVoteRecorded: vote.noVoteRecorded.length
              })}
              {vote.date && (
                <Words as="span">
                  {formatDate(
                    DateTime.fromISO(vote.date),
                    i18n.language,
                    DateTime.DATE_MED
                  )}
                </Words>
              )}
              <Fold>
                <summary>{t("thread.reports.members")}</summary>
                {SIDES.filter(side => vote[side].length > 0).map(side => (
                  <Words key={side}>
                    <strong>
                      {t(`thread.reports.side.${side}`, {
                        count: vote[side].length
                      })}
                    </strong>{" "}
                    {memberList(vote[side])}
                  </Words>
                ))}
              </Fold>
            </div>
          )
        })
      )}
    </li>
  )
}

function Votes({
  votes,
  reports
}: {
  votes: ThreadVote[]
  reports: ThreadReport[]
}) {
  const { t } = useTranslation("issues")
  const onBill = votes.filter(v => !v.onAmendment)
  const onAmendments = votes.filter(v => v.onAmendment)
  return (
    <Section id="votes" aria-labelledby="votes-title">
      <SectionTitle id="votes-title">{t("thread.votes.title")}</SectionTitle>
      {reports.length > 0 && (
        <>
          <Part as="h3">{t("thread.reports.title")}</Part>
          <Line>{t("thread.reports.lead")}</Line>
          <VoteList aria-label={t("thread.reports.title")}>
            {reports.map((report, i) => (
              <Report key={i} report={report} />
            ))}
          </VoteList>
          <Part as="h3">{t("thread.votes.floor")}</Part>
        </>
      )}
      {votes.length === 0 ? (
        <Line>{t("thread.votes.none")}</Line>
      ) : (
        <>
          <Line>{t("thread.votes.lead")}</Line>
          {onBill.length > 0 && (
            <VoteList>
              {onBill.map(vote => (
                <Vote key={vote.id} vote={vote} />
              ))}
            </VoteList>
          )}
          {onAmendments.length > 0 && (
            <Fold open={onBill.length === 0}>
              <summary>
                {t("thread.votes.amendments", { count: onAmendments.length })}
              </summary>
              <VoteList>
                {onAmendments.map(vote => (
                  <Vote key={vote.id} vote={vote} />
                ))}
              </VoteList>
            </Fold>
          )}
        </>
      )}
    </Section>
  )
}

/**
 * A thread's page: one proposal, followed across the bill numbers the
 * legislature's record ties together (threads.ts). At its head, what the
 * proposal is called now, how far it got and where testimony on it goes.
 * Then what it would do, how it moved from number to number, the votes on
 * it, the testimony filed on any of its numbers, what was said at its
 * hearing, and its bills with what joins them.
 */
export function ThreadPage({
  issue,
  hearing,
  hearingName,
  held,
  thread,
  summary,
  journey,
  chart,
  votes,
  reports,
  texts,
  synthesis,
  conference,
  testimonyListed,
  neighbors,
  threadCount
}: ThreadPageProps) {
  const { t, i18n } = useTranslation("issues")
  const { lobbyingTable } = useFlags()
  const issueName = issue.name ?? t(`catalog.issues.${issue.id}`)
  const { carriedBy, heard, later, links } = thread
  const now = formatBillId(carriedBy.id)
  const starts = hearing.startsAt
    ? DateTime.fromMillis(hearing.startsAt, { zone: timeZone })
    : null
  const hearingDate = starts
    ? formatDate(starts, i18n.language, DateTime.DATE_MED)
    : null
  const at = STAGES.indexOf(thread.stage)
  const hearingLink = maple.hearing(hearing)
  const subIssue = hearingHref(issue.court, issue.id, hearing.eventId)
  // Each term is explained once on the page.
  const seen = new Set<string>()
  const billsSeen = new Set<string>()
  const parts: [string, number | null][] = [
    ...(summary ? [["summary", null] as [string, null]] : []),
    ["path", null],
    ...(texts.length > 0 ? [["text", texts.length] as [string, number]] : []),
    [
      "votes",
      votes.filter(v => !v.onAmendment).length +
        reports.filter(r => r.votes.length > 0).length || null
    ],
    ["testimony", testimonyListed ? thread.testimony.length : null],
    ...(synthesis ? [["said", null] as [string, null]] : []),
    ["hearing", null],
    ...(lobbyingTable ? [["lobbying", null] as [string, null]] : []),
    ["bills", heard.length + later.length]
  ]
  return (
    <PageColumn>
      <Trail
        court={issue.court}
        topic={isIssue(issue.id) ? issueOf(issue.id).topic : null}
        issue={{ id: issue.id, name: issueName }}
        hearing={{
          id: hearing.eventId,
          name: hearingName ?? t("catalog.unnamed")
        }}
      />
      <Top as="header">
        <div>
          <Eyebrow>{t("thread.eyebrow", { court: issue.court })}</Eyebrow>
          <Title>{carriedBy.title || now}</Title>
          <Standing>
            <Reached>
              {t(`hearing.status.${endOf(thread) ?? thread.stage}`)}
            </Reached>
            <Dots aria-hidden="true">
              {STAGES.map((stage, i) => (
                <li key={stage} data-reached={i <= at} />
              ))}
            </Dots>
          </Standing>
          <Line>
            {t(held ? "thread.heard" : "thread.to_be_heard", {
              count: heard.length,
              date: hearingDate
            })}
            {later.length > 0 &&
              ` ${t("hearing.thread_later", { count: later.length })}`}{" "}
            <DottedInternal href={maple.bill(carriedBy)}>
              {t("hearing.carried_by", { bill: now })}
            </DottedInternal>
          </Line>
        </div>
        <Testify aria-labelledby="testify-title">
          <h2 id="testify-title">{t("hearing.your.title")}</h2>
          {t("thread.your", { bill: now })}
          <div>
            <Primary href={testifyHref(carriedBy)}>
              {t("hearing.write", { bill: now })}
            </Primary>
          </div>
          <FollowThread
            thread={{
              court: issue.court,
              issueId: issue.id,
              hearingId: hearing.eventId,
              billId: thread.id,
              title: carriedBy.title,
              billIds: [...heard, ...later].map(b => b.id)
            }}
          />
        </Testify>
      </Top>
      {conference && <ConferenceCallout conference={conference} of="thread" />}
      <Jump aria-label={t("contents")}>
        <ul>
          {parts.map(([part, count]) => (
            <li key={part}>
              <Internal href={`#${part}`}>
                {t(`thread.nav.${part}`)}
                {count !== null && <span>{count}</span>}
              </Internal>
            </li>
          ))}
        </ul>
      </Jump>
      {summary && (
        <Section id="summary" aria-labelledby="summary-title">
          <SectionTitle id="summary-title">
            {t("thread.nav.summary")}
          </SectionTitle>
          <Summary>{summary.text}</Summary>
          <Small>
            {t(
              summary.billId === carriedBy.id
                ? "thread.summary.of_now"
                : "thread.summary.of_earlier",
              { bill: formatBillId(summary.billId), now }
            )}{" "}
            {t("thread.summary.ai")}{" "}
            <DottedInternal href="/about/how-maple-uses-ai">
              {t("thread.summary.ai_link")}
            </DottedInternal>
          </Small>
        </Section>
      )}
      <Section id="path" aria-labelledby="path-title">
        <SectionTitle id="path-title">{t("thread.nav.path")}</SectionTitle>
        <Line>{t("thread.path.lead")}</Line>
        {chart && chart.ties.length > 0 ? (
          <LineagePicture
            chart={chart}
            court={issue.court}
            carriedBy={carriedBy.id}
            hearingDay={held && starts ? starts.toISODate() : null}
          />
        ) : (
          <Line>
            {t(
              heard.length + later.length > 1
                ? "thread.path.same_title"
                : "thread.path.one_number"
            )}
          </Line>
        )}
        {journey.length > 0 ? (
          <Steps aria-label={t("thread.path.steps")}>
            {journey.map((step, i) => (
              <Step
                key={i}
                step={step}
                court={issue.court}
                hearingLink={hearingLink}
                seen={seen}
              />
            ))}
          </Steps>
        ) : (
          <Line>{t("thread.path.no_steps")}</Line>
        )}
        <Small>{t("thread.path.note")}</Small>
      </Section>
      {texts.length > 0 && (
        <Section id="text" aria-labelledby="text-title">
          <SectionTitle id="text-title">{t("thread.nav.text")}</SectionTitle>
          <Line>{t("thread.text.lead")}</Line>
          <VoteList aria-label={t("thread.nav.text")}>
            {texts.map(pair => {
              const names = {
                from: formatBillId(pair.from),
                to: formatBillId(pair.to)
              }
              return (
                <li key={`${pair.from}-${pair.to}`}>
                  <What>{t("thread.text.pair", names)}</What>
                  <Words as="span">
                    {t("thread.text.counts", {
                      ...names,
                      ...pair.counts,
                      total:
                        pair.counts.same +
                        pair.counts.changed +
                        pair.counts.added
                    })}{" "}
                    {t("thread.text.words", {
                      before: pair.words.from,
                      after: pair.words.to
                    })}
                  </Words>
                  <Refs>
                    <DottedInternal
                      href={compareHref(
                        issue.court,
                        issue.id,
                        hearing.eventId,
                        thread.id,
                        pair.from,
                        pair.to
                      )}
                    >
                      {t("thread.text.compare")}
                    </DottedInternal>
                  </Refs>
                </li>
              )
            })}
          </VoteList>
        </Section>
      )}
      <Votes votes={votes} reports={reports} />
      <Section id="testimony" aria-labelledby="testimony-title">
        <SectionTitle id="testimony-title">
          {t("hearing.testimony.title")}
        </SectionTitle>
        {!testimonyListed ? (
          <Line>{t("hearing.testimony.unread")}</Line>
        ) : thread.testimony.length === 0 ? (
          <Line>{t("thread.testimony.none")}</Line>
        ) : (
          <>
            <Line>{t("hearing.testimony.lead")}</Line>
            <Filed>
              {thread.testimony.map(entry => (
                <Entry key={entry.id} entry={entry} />
              ))}
            </Filed>
          </>
        )}
        <Line>
          <DottedInternal href={testifyHref(carriedBy)}>
            {t("hearing.write", { bill: now })}
          </DottedInternal>
        </Line>
      </Section>
      {synthesis && (
        <ThreadSynthesis record={synthesis} eventId={hearing.eventId} />
      )}
      <Section id="hearing" aria-labelledby="hearing-title">
        <SectionTitle id="hearing-title">
          {t("thread.nav.hearing")}
        </SectionTitle>
        <Line>
          {[hearing.committeeName, hearingDate].filter(Boolean).join(" · ")}{" "}
          <DottedInternal href={hearingLink}>{t("heard.link")}</DottedInternal>
        </Line>
        {hearing.transcripts.length > 0 ? (
          <HearingSearch
            hearing={hearing}
            inputId="thread-said"
            suggestions={heard.slice(0, 4).map(b => b.id.replace(/\D/g, ""))}
          />
        ) : (
          <Line>{t("thread.hearing.no_transcript")}</Line>
        )}
      </Section>
      {lobbyingTable && (
        <ThreadLobbying
          court={issue.court}
          ids={[...heard, ...later].map(b => b.id)}
        />
      )}
      <Section id="bills" aria-labelledby="bills-title">
        <SectionTitle id="bills-title">{t("thread.nav.bills")}</SectionTitle>
        <Part as="h3">{t("hearing.heard_here")}</Part>
        <BillList bills={heard} seen={billsSeen} />
        {later.length > 0 && (
          <>
            <Part as="h3">{t("hearing.later_numbers")}</Part>
            <BillList bills={later} seen={billsSeen} />
          </>
        )}
        {links.length > 0 ? (
          <Why open>
            <summary>{t("hearing.why")}</summary>
            <ul>
              {links.map((link, i) => (
                <LinkLine key={i} link={link} />
              ))}
            </ul>
          </Why>
        ) : (
          <Line>{t("thread.bills.alone")}</Line>
        )}
      </Section>
      <Section aria-labelledby="others-title">
        <SectionTitle id="others-title">
          {t("thread.others.title")}
        </SectionTitle>
        {neighbors.length > 0 && (
          <Others>
            {neighbors.map(other => (
              <li key={other.id}>
                <DottedInternal
                  href={threadHref(
                    issue.court,
                    issue.id,
                    hearing.eventId,
                    other.id
                  )}
                >
                  {other.title
                    ? shortTitle(other.title)
                    : formatBillId(other.billId)}
                </DottedInternal>
                <span>{t(`hearing.status.${other.stage}`)}</span>
              </li>
            ))}
          </Others>
        )}
        <Line>
          <DottedInternal href={subIssue}>
            {t("thread.others.all", { count: threadCount })}
          </DottedInternal>
        </Line>
      </Section>
    </PageColumn>
  )
}

/** The page's title in the browser's tab. */
export const threadTitle = (props: Pick<ThreadPageProps, "thread">) =>
  nameOf(props.thread)
