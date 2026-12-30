import { BillStatusKey, JOURNEY_STEPS } from "functions/src/shared"
import { DateTime } from "luxon"
import { useTranslation } from "next-i18next"
import { useState } from "react"
import styled from "styled-components"
import {
  lawByVotersWords,
  passedBy,
  petitionUnknownWords,
  questionWords,
  stageWords
} from "../bill/statusWords"
import {
  DottedInternal,
  Eyebrow,
  PageColumn,
  Title
} from "../conference/styles"
import { timeZone } from "../db/events"
import { formatBillId } from "../formatting"
import { isIssue, issueOf } from "../getStarted/issues"
import { LawCallout } from "../laws/LawCallout"
import type { LawRef } from "../laws/places"
import { External, maple } from "../links"
import { LetterSummary } from "../testimony/SentBy"
import { compareHref, partHref, threadHref } from "./address"
import { useFlags } from "../featureFlags"
import { InBiggerBill } from "./BiggerBills"
import { fatesOf } from "./fates"
import { foldMark } from "./foldMark"
import { FollowThread } from "./FollowThread"
import { splitTerms } from "./glossary"
import { HearingSearch } from "./HearingSearch"
import { Beside, useHearingName } from "./HearingMenu"
import { namesOfHearing } from "./hearingNames"
import {
  BillList,
  Entries,
  LinkLine,
  nameOf,
  Part,
  Primary,
  Testify,
  testifyHref,
  Top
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
import { Method, SectionMenu, Why } from "./parts"
import type { NamedMember, ThreadReport } from "./reports"
import { lastDayOf, sessionOver, sessionYears } from "./session"
import { shortTitle } from "./shortTitle"
import { endOf, standingOf, statusWords } from "./standing"
import { StandingTrack } from "./StandingMark"
import { Term } from "./Term"
import { ThreadLobbying } from "./ThreadLobbying"
import { ThreadRecord } from "./ThreadRecord"
import { ThreadSynthesis } from "./ThreadSynthesis"
import { foldLetters, sendersOf } from "./testimony"
import { Trail } from "./Trail"
import { useLanding } from "./useLanding"
import { usePartName } from "./usePartName"
import type { ThreadVote } from "./votes"

/** Where the proposal stands, in words, under the steps it took. */
const Standing = styled.p`
  margin: 0.875rem 0 0;
  font-size: 1.125rem;
  line-height: 1.4;
  color: var(--maple-text-body);

  strong {
    color: var(--maple-text-strong);
  }
`

/** Shows or hides the Legislature's own wording under each step. */
const Wording = styled.label`
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.75rem;
  margin-top: 0.75rem;
  font-size: 0.9375rem;
  color: var(--maple-text-body);
  cursor: pointer;

  input {
    width: 1.125rem;
    height: 1.125rem;
    accent-color: var(--maple-brand-primary);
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
      align-items: baseline;
    }
  }
`

/** A step's bills, and the hearing's link, on the step's own line. */
const Refs = styled.span`
  margin-left: 0.5rem;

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
  margin: 0.5rem 0 0;

  summary {
    ${foldMark}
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

/** The kinds that are steps of the one set of words for where a bill
 * stands (functions/src/shared/billStatus.ts). */
const SHARED_STEPS: Partial<Record<JourneyStep["kind"], BillStatusKey>> =
  JOURNEY_STEPS

const billList = (ids: string[]) => ids.map(formatBillId).join(", ")

function Step({
  step,
  court,
  hearingLink,
  worded,
  seen
}: {
  step: JourneyStep
  court: number
  hearingLink: string
  /** Whether to quote the Legislature's wording of the step. */
  worded: boolean
  seen: Set<string>
}) {
  const { t, i18n } = useTranslation("issues")
  const date = step.date
    ? formatDate(DateTime.fromISO(step.date), i18n.language, DateTime.DATE_MED)
    : null
  // A step of the one set every page uses is said in its words; the rest
  // are events on the way, in this page's own.
  const shared = SHARED_STEPS[step.kind]
  const kind =
    step.kind === "passed" && step.branch
      ? passedBy(t, step.branch)
      : shared
      ? t(stageWords(shared))
      : BY_CHAMBER.has(step.kind) && step.branch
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
        {step.actions.length > 0 ? (
          worded &&
          step.actions.map((action, line) => (
            <Words key={line}>
              “
              {splitTerms(action, seen).map((part, i) =>
                part.term ? (
                  <Term
                    key={i}
                    id={`step-${step.date}-${step.bills[0]}-${line}-${part.term}`}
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
          ))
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
      {(votes.length > 0 || reports.length > 0) && (
        <Method>
          {[
            votes.length > 0 ? t("thread.votes.lead") : null,
            reports.length > 0 ? t("thread.reports.lead") : null
          ]
            .filter(Boolean)
            .join(" ")}
        </Method>
      )}
    </Section>
  )
}

/**
 * A proposal's page: one idea, followed across the bill numbers the
 * legislature's record ties together (threads.ts). The pages say "proposal"
 * for what the code calls a thread.
 *
 * At its head, what it is called now, where it stands and what a reader can
 * do about it. Then what it would do, how it moved, the votes on it, what
 * people said, and the record behind all of that. Each part gives its facts
 * first and folds how they were read under them.
 */
export function ThreadPage({
  issue,
  hearing,
  hearingName,
  part,
  record,
  outside,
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
  biggerBills,
  testimonyListed,
  neighbors,
  threadCount,
  laws
}: ThreadPageProps & {
  /** The laws its bills became, where the law pages are on. */
  laws?: LawRef[]
}) {
  const { t, i18n } = useTranslation("issues")
  const { lobbyingTable, formLetterGroups } = useFlags()
  useLanding()
  const letters = formLetterGroups ? sendersOf(thread.testimony) : null
  const titleOf = useHearingName()
  const partName = usePartName()
  const [worded, setWorded] = useState(false)
  const issueName = issue.name ?? t(`catalog.issues.${issue.id}`)
  const { carriedBy, heard, later, links } = thread
  const now = formatBillId(carriedBy.id)
  const starts = hearing.startsAt
    ? DateTime.fromMillis(hearing.startsAt, { zone: timeZone })
    : null
  const hearingDate = starts
    ? formatDate(starts, i18n.language, DateTime.DATE_MED)
    : null
  const end = endOf(thread)
  const standing = standingOf(thread.stage, end)
  // What did not become law ends with its session.
  const over = sessionOver(issue.court)
  const fates = fatesOf(t, i18n.language, {
    aside: thread.aside,
    carriedBy: carriedBy.id,
    standing,
    over
  })
  const petition = thread.petition ?? null
  const approvalDated = journey.some(step => step.kind === "law")
  // The voters' decision is a later step than any on the bill's own record,
  // unless that is where it is.
  const decidedElsewhere =
    petition !== null && petition.standing !== "before" && !approvalDated
  const asked =
    petition && (petition.question !== null || !approvalDated)
      ? questionWords(t, petition)
      : null
  // One the Legislature is done with, whatever its session.
  const petitionOver =
    petition !== null &&
    ["rejected", "notOnBallot", "noResult"].includes(petition.standing)
  const dead = over && standing !== "law" && standing !== "petition"
  // Where a bill of it was set aside and it was not, the latest step is the
  // latest on the bill that carries it.
  const lastDay =
    (fates.length > 0 &&
      standing !== "aside" &&
      carriedBy.latestAction?.date?.slice(0, 10)) ||
    journey.reduce(
      (last, step) => (step.date && step.date > last ? step.date : last),
      ""
    )
  const latest = lastDay
    ? formatDate(DateTime.fromISO(lastDay), i18n.language, DateTime.DATE_MED)
    : null
  const numbers = heard.length + later.length
  // Filed under the same title, and not a number it moved to.
  const alsoFiled = later.filter(({ id }) =>
    links.every(l => l.kind === "title" || (l.from !== id && l.to !== id))
  )
  // The picture shows each move from number to number, so the steps leave
  // those out until every step is asked for.
  const drawn = chart !== null && chart.ties.length > 0
  const steps =
    worded || !drawn ? journey : journey.filter(step => step.kind !== "moved")
  const hearingLink = maple.hearing(hearing)
  // The part above the page, named as its own page names it. A proposal
  // another committee heard has none where its issue goes by hearings.
  const above = part
    ? { id: part.id, name: partName(issue.id, part.id, part.name) }
    : {
        id: hearing.eventId,
        name:
          namesOfHearing({ id: hearing.eventId, label: hearingName }).name ??
          titleOf(hearingName, hearing.startsAt)
      }
  // Each term is explained once on the page.
  const seen = new Set<string>()
  const billsSeen = new Set<string>()
  const parts: [string, number | null][] = [
    ...(summary ? [["summary", null] as [string, null]] : []),
    ["path", null],
    ...(biggerBills?.length ? [["bigger", null] as [string, null]] : []),
    [
      "votes",
      votes.filter(v => !v.onAmendment).length +
        reports.filter(r => r.votes.length > 0).length || null
    ],
    ["testimony", testimonyListed ? thread.testimony.length || null : null],
    ...(synthesis ? [["said", null] as [string, null]] : []),
    ["hearing", null],
    ...(texts.length > 0 ? [["text", null] as [string, null]] : []),
    ...(lobbyingTable ? [["lobbying", null] as [string, null]] : []),
    ["bills", numbers]
  ]
  return (
    <PageColumn>
      <Trail
        court={issue.court}
        topic={isIssue(issue.id) ? issueOf(issue.id).topic : null}
        issue={{ id: issue.id, name: issueName }}
        part={outside ? undefined : above}
      />
      <Top as="header">
        <div>
          <Eyebrow>
            {t("thread.eyebrow", { session: sessionYears(issue.court) })}
          </Eyebrow>
          <Title>{nameOf(thread)}</Title>
          <Line>
            <DottedInternal href={maple.bill(carriedBy)}>{now}</DottedInternal>
            {carriedBy.title && `, ${carriedBy.title}`}
          </Line>
          <StandingTrack stage={thread.stage} end={end} over={over} />
          <Standing>
            <strong>
              {petition?.standing === "approved"
                ? t(lawByVotersWords)
                : t(statusWords(thread.stage, end, over))}
            </strong>
            {asked && ` · ${asked}`}
            {latest &&
              !decidedElsewhere &&
              ` · ${t("thread.latest", { date: latest })}`}
          </Standing>
          {fates.length > 0 && <Line>{fates.join(" ")}</Line>}
          {petition?.standing === "noResult" && (
            <Line>{t(petitionUnknownWords)}</Line>
          )}
          <Line>
            {t(held ? "thread.heard" : "thread.to_be_heard", {
              count: heard.length,
              bills: billList(heard.map(b => b.id)),
              date: hearingDate
            })}
            {alsoFiled.length > 0 &&
              ` ${t("thread.also_filed", {
                bills: billList(alsoFiled.map(b => b.id))
              })}`}
            {later.length > alsoFiled.length &&
              ` ${t("thread.renumbered", { count: numbers, bill: now })}`}
          </Line>
        </div>
        <Testify aria-labelledby="testify-title">
          <h2 id="testify-title">{t("hearing.your.title")}</h2>
          {t(
            petition && petition.standing !== "before"
              ? `thread.your_petition.${petition.standing}`
              : dead
              ? // The Governor can sign a bill for some days after the end.
                ["passedBoth", "conference", "toGovernor"].includes(
                  thread.stage
                )
                ? "thread.your_over_passed"
                : "thread.your_over"
              : standing === "law" || standing === "aside"
              ? `thread.your_${standing}`
              : "thread.your",
            {
              bill: now,
              year: petition?.year,
              session: sessionYears(issue.court),
              ended: lastDayOf(issue.court)
                ?.setLocale(i18n.language)
                .toLocaleString(DateTime.DATE_FULL)
            }
          )}
          {standing !== "law" && !dead && !petitionOver && (
            <div>
              <Primary href={testifyHref(carriedBy)}>
                {t("hearing.write", { bill: now })}
              </Primary>
            </div>
          )}
          <FollowThread
            ended={
              dead ||
              petition?.standing === "rejected" ||
              petition?.standing === "notOnBallot"
            }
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
      <LawCallout court={issue.court} laws={laws} of="proposal" />
      {conference && <ConferenceCallout conference={conference} of="thread" />}
      {record && part && isIssue(issue.id) && (
        <ThreadRecord
          court={issue.court}
          issue={issue.id}
          part={part}
          billId={thread.id}
          name={nameOf(thread)}
          record={record}
        />
      )}
      <Beside className={conference || laws?.length ? "mt-4" : undefined}>
        <SectionMenu parts={parts} />
        <div>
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
            {drawn ? (
              <LineagePicture
                chart={chart}
                court={issue.court}
                carriedBy={carriedBy.id}
                hearingDay={held && starts ? starts.toISODate() : null}
              />
            ) : (
              <Line>
                {t(
                  numbers > 1
                    ? "thread.path.same_title"
                    : "thread.path.one_number"
                )}
              </Line>
            )}
            {journey.length > 0 ? (
              <>
                {journey.some(step => step.actions.length > 0) && (
                  <Wording>
                    <input
                      type="checkbox"
                      checked={worded}
                      onChange={e => setWorded(e.target.checked)}
                    />
                    {t("thread.path.wording")}
                  </Wording>
                )}
                <Steps aria-label={t("thread.path.steps")}>
                  {steps.map((step, i) => (
                    <Step
                      key={i}
                      step={step}
                      court={issue.court}
                      hearingLink={hearingLink}
                      worded={worded}
                      seen={seen}
                    />
                  ))}
                </Steps>
              </>
            ) : (
              <Line>{t("thread.path.no_steps")}</Line>
            )}
            <Method>
              {t("thread.path.lead")} {t("thread.path.note")}
            </Method>
          </Section>
          {biggerBills?.map((found, i) => (
            <InBiggerBill
              key={found.bill.key}
              id={i > 0 ? `bigger-${i + 1}` : undefined}
              found={found}
              issueId={issue.id}
              carrier={thread.carriedBy.id}
            />
          ))}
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
                {letters && (
                  <Line>
                    <LetterSummary
                      letters={
                        foldLetters(thread.testimony).filter(e => e.sent).length
                      }
                      sentBy={letters.sentBy}
                      atLeast={letters.atLeast}
                    />
                  </Line>
                )}
                <Entries entries={thread.testimony} />
                <Method>{t("hearing.testimony.lead")}</Method>
              </>
            )}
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
              <DottedInternal href={hearingLink}>
                {t("heard.link")}
              </DottedInternal>
            </Line>
            {hearing.transcripts.length > 0 ? (
              <HearingSearch
                hearing={hearing}
                inputId="thread-said"
                suggestions={heard
                  .slice(0, 4)
                  .map(b => b.id.replace(/\D/g, ""))}
              />
            ) : (
              <Line>{t("thread.hearing.no_transcript")}</Line>
            )}
          </Section>
          {texts.length > 0 && (
            <Section id="text" aria-labelledby="text-title">
              <SectionTitle id="text-title">
                {t("thread.nav.text")}
              </SectionTitle>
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
                        })}
                      </Words>
                      <Refs>
                        <DottedInternal
                          href={compareHref(
                            issue.court,
                            issue.id,
                            above.id,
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
              <Method>{t("thread.text.lead")}</Method>
            </Section>
          )}
          {lobbyingTable && (
            <ThreadLobbying
              court={issue.court}
              ids={[...heard, ...later].map(b => b.id)}
            />
          )}
          <Section id="bills" aria-labelledby="bills-title">
            <SectionTitle id="bills-title">
              {t("thread.nav.bills")}
            </SectionTitle>
            <Part as="h3">{t("hearing.heard_here")}</Part>
            <BillList bills={heard} seen={billsSeen} />
            {later.length > 0 && (
              <>
                <Part as="h3">{t("hearing.later_numbers")}</Part>
                <BillList bills={later} seen={billsSeen} />
              </>
            )}
            {links.length > 0 ? (
              <Why>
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
          {!outside && (
            <Section aria-labelledby="others-title">
              <SectionTitle id="others-title">
                {part
                  ? t("thread.others.in_part", { part: above.name })
                  : t("thread.others.title")}
              </SectionTitle>
              {neighbors.length > 0 && (
                <Others>
                  {neighbors.map(other => (
                    <li key={other.id}>
                      <DottedInternal
                        href={threadHref(
                          issue.court,
                          issue.id,
                          above.id,
                          other.id
                        )}
                      >
                        {other.title
                          ? shortTitle(other.title)
                          : formatBillId(other.billId)}
                      </DottedInternal>
                      <span>
                        {t(statusWords(other.stage, other.end, over))}
                      </span>
                    </li>
                  ))}
                </Others>
              )}
              <Line>
                <DottedInternal
                  href={partHref(issue.court, issue.id, above.id)}
                >
                  {t(part ? "thread.others.all_in_part" : "thread.others.all", {
                    count: threadCount
                  })}
                </DottedInternal>
              </Line>
            </Section>
          )}
        </div>
      </Beside>
    </PageColumn>
  )
}

/** The page's title in the browser's tab. */
export const threadTitle = (props: Pick<ThreadPageProps, "thread">) =>
  nameOf(props.thread)
