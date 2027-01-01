import {
  BillStatusKey,
  FOLLOW_PLACE,
  JOURNEY_STEPS
} from "functions/src/shared"
import { DateTime } from "luxon"
import { useTranslation } from "next-i18next"
import { ReactNode, useState } from "react"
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
import { useFlags } from "../featureFlags"
import { formatBillId } from "../formatting"
import { issueOf } from "../getStarted/issues"
import { External, maple } from "../links"
import { LetterSummary } from "../testimony/SentBy"
import { compareHref, partHref, proposalHref } from "./address"
import { InBiggerBill } from "./BiggerBills"
import { CompareLinks, Differences } from "./Differences"
import { allAlike, fateOf, fatesOf } from "./fates"
import { foldMark } from "./foldMark"
import { FollowThread } from "./FollowThread"
import { splitTerms } from "./glossary"
import { Beside } from "./HearingMenu"
import { HearingSearch } from "./HearingSearch"
import {
  Entries,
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
import { Labels } from "./Labels"
import { LineagePicture } from "./LineagePicture"
import type {
  CameFrom,
  MoveLine,
  ProposalBill,
  ProposalPageProps,
  ProposalRef,
  WentTo
} from "./loadProposal"
import { Method, SectionMenu, Why } from "./parts"
import { ProposalRecord } from "./ProposalRecord"
import { soleCommittee } from "./record"
import type { NamedMember, ThreadReport } from "./reports"
import { lastDayOf, sessionOver, sessionYears } from "./session"
import { shortTitle } from "./shortTitle"
import { standingOf } from "./standing"
import { StandingTrack } from "./StandingMark"
import { Term } from "./Term"
import { foldLetters, sendersOf } from "./testimony"
import { ThreadLobbying } from "./ThreadLobbying"
import { ThreadSynthesis } from "./ThreadSynthesis"
import { Trail } from "./Trail"
import { useLanding } from "./useLanding"
import { usePartName } from "./usePartName"
import type { ThreadVote } from "./votes"

/** Where each of its bills stands, under the steps. */
const Statuses = styled.ul`
  list-style: none;
  margin: 0.875rem 0 0;
  padding: 0;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--maple-text-body);

  > li + li {
    margin-top: 0.75rem;
  }
  p {
    margin: 0;
    font-size: 1.125rem;
    line-height: 1.4;
  }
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

/** The proposal's record in date order: a rule down the side, a mark at each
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

/** Bills that went into this one, or that this one went into. */
/** What else a combined proposal's reader can follow. */
const FollowSubjects = styled.div`
  margin-top: 1rem;
  font-size: 0.875rem;
  line-height: 1.5;

  ul {
    margin: 0.25rem 0 0;
    padding-left: 1.25rem;
  }
  li {
    padding: 0.25rem 0;
  }
`

const Linked = styled.ul`
  list-style: none;
  margin: 0.75rem 0 0;
  padding: 0;

  > li {
    padding: 0.625rem 0;
    border-top: 1px solid var(--maple-surface-border);
    font-size: 0.9375rem;
    line-height: 1.5;
    color: var(--maple-text-body);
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
  worded,
  seen
}: {
  step: JourneyStep
  court: number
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
            {step.hearing !== undefined && (
              <DottedInternal href={maple.hearing({ eventId: step.hearing })}>
                {t("heard.link")}
              </DottedInternal>
            )}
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

/** A committee's report on one of the proposal's bills, and how its members
 * voted on it. */
function Report({
  report,
  committee
}: {
  report: ThreadReport
  /** What the line calls the committee; null where the record has no name. */
  committee: string | null
}) {
  const { t, i18n } = useTranslation("issues")
  return (
    <li>
      <What>
        {committee
          ? t("thread.reports.line", { committee, action: report.action })
          : report.action}
      </What>
      <Words as="span">{formatBillId(report.bill)}</Words>
      {report.votes.map((vote, i) => {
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
      })}
    </li>
  )
}

/** The reports no members' vote is on record for, in one line: each bill with
 * what the committee recommended on it. */
function NoVote({
  reports,
  nameOf
}: {
  reports: ThreadReport[]
  nameOf: (report: ThreadReport) => string | null
}) {
  const { t } = useTranslation("issues")
  // Bills a committee reported alike are together.
  const alike = new Map<string, string[]>()
  for (const report of reports) {
    const committee = nameOf(report)
    const what = committee
      ? t("thread.reports.line", { committee, action: report.action })
      : report.action
    alike.set(what, [...(alike.get(what) ?? []), formatBillId(report.bill)])
  }
  return (
    <Line>
      {t("thread.reports.no_vote", {
        bills: [...alike]
          .map(([what, bills]) => `${bills.join(", ")} (${what})`)
          .join("; ")
      })}
    </Line>
  )
}

function Votes({
  votes,
  reports,
  isSole
}: {
  votes: ThreadVote[]
  reports: ThreadReport[]
  /** Whether a committee is the one whose full name is already given. */
  isSole: (committee: { code?: string | null; name: string | null }) => boolean
}) {
  const { t } = useTranslation("issues")
  const onBill = votes.filter(v => !v.onAmendment)
  const onAmendments = votes.filter(v => v.onAmendment)
  const voted = reports.filter(report => report.votes.length > 0)
  const unvoted = reports.filter(report => report.votes.length === 0)
  const nameOf = ({ committee }: ThreadReport) =>
    isSole(committee)
      ? t("thread.reports.the_committee")
      : committee.name ??
        (committee.code
          ? t("thread.reports.unnamed", { code: committee.code })
          : null)
  return (
    <Section id="votes" aria-labelledby="votes-title">
      <SectionTitle id="votes-title">{t("thread.votes.title")}</SectionTitle>
      {reports.length > 0 && (
        <>
          <Part as="h3">{t("thread.reports.title")}</Part>
          {voted.length > 0 && (
            <VoteList aria-label={t("thread.reports.title")}>
              {voted.map((report, i) => (
                <Report key={i} report={report} committee={nameOf(report)} />
              ))}
            </VoteList>
          )}
          {unvoted.length > 0 && <NoVote reports={unvoted} nameOf={nameOf} />}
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

/** The record's own words for a move, and their day. */
function RecordWords({ line }: { line: MoveLine }) {
  const { t, i18n } = useTranslation("issues")
  const date =
    line.date &&
    formatDate(DateTime.fromISO(line.date), i18n.language, DateTime.DATE_MED)
  return (
    <Words>
      {t(date ? "proposal.record_line" : "proposal.record_line_undated", {
        bill: formatBillId(line.on),
        action: line.action,
        date
      })}
    </Words>
  )
}

const ProposalLink = ({
  court,
  proposal: { id },
  bill,
  children
}: {
  court: number
  proposal: ProposalRef
  bill?: string
  children?: ReactNode
}) => (
  <DottedInternal href={proposalHref(court, id)}>
    {children ?? formatBillId(bill ?? id)}
  </DottedInternal>
)

/** Where one of the proposal's bills stands: in plain words, with the
 * Legislature's own under them. One that went into another says where that is
 * now: it is not dead while the bill it went into goes on. */
function BillStands({
  court,
  bill,
  went,
  over,
  words,
  alone
}: {
  court: number
  bill: ProposalBill
  went: WentTo[]
  over: boolean
  /** Said in place of the bill's own status, for a petition. */
  words?: string
  alone: boolean
}) {
  const { t, i18n } = useTranslation("issues")
  const latest = bill.latest
  const date =
    latest?.date &&
    formatDate(DateTime.fromISO(latest.date), i18n.language, DateTime.DATE_MED)
  return (
    <li>
      <p>
        <DottedInternal href={maple.bill({ court, id: bill.id })}>
          {formatBillId(bill.id)}
        </DottedInternal>
        {" · "}
        <strong>{words ?? fateOf(t, i18n.language, bill, over)}</strong>
      </p>
      {went.length > 0
        ? went.map(({ to, proposal, line, within, others, now }) => (
            <div key={to}>
              {(others > 0 || line.how === "attached") && (
                <span>
                  {others > 0
                    ? t(`proposal.with_others.${line.how}`, {
                        count: others,
                        to: formatBillId(to)
                      })
                    : t("proposal.attached_alone", {
                        to: formatBillId(to)
                      })}{" "}
                </span>
              )}
              {within ? null : now && proposal ? (
                <span>
                  {t(
                    now.fate.id === to
                      ? "proposal.stands_now"
                      : "proposal.stands_now_later",
                    {
                      bill: formatBillId(now.fate.id),
                      status: fateOf(t, i18n.language, now.fate, over)
                    }
                  )}{" "}
                  <ProposalLink court={court} proposal={now.proposal}>
                    {t("proposal.see", { bill: formatBillId(now.fate.id) })}
                  </ProposalLink>
                </span>
              ) : (
                <span>{t("proposal.no_copy", { bill: formatBillId(to) })}</span>
              )}
              <RecordWords line={line} />
            </div>
          ))
        : latest && (
            <Words>
              “{latest.action}”{date && ` · ${date}`}
            </Words>
          )}
      {!alone && bill.counts && bill.counts.total > 0 && (
        <Words>{t("testimony_count", { count: bill.counts.total })}</Words>
      )}
    </li>
  )
}

/** The bills that went into this one: what the Legislature combined, or the
 * one bill a new draft was written from. */
function CameFromSection({
  court,
  came,
  combined,
  hasTexts
}: Pick<ProposalPageProps, "court" | "came" | "combined"> & {
  hasTexts: boolean
}) {
  const { t } = useTranslation("issues")
  const count = combined.replaced.length + combined.attached.length
  const by = (how: MoveLine["how"]) =>
    came.filter(({ line }) => line.how === how)
  const [replaced, attached, texts] = [
    by("replaced"),
    by("attached"),
    by("text")
  ]
  const list = (own: CameFrom[]) => (
    <Linked>
      {own.map(({ bill, to, proposal, line, testimony }) => (
        <li key={`${bill}-${to}`}>
          <ProposalLink court={court} proposal={proposal} bill={bill} />
          {proposal.title && ` · ${shortTitle(proposal.title)}`}
          {testimony > 0 &&
            ` · ${t("proposal.came.testimony", { count: testimony })}`}
          <RecordWords line={line} />
        </li>
      ))}
    </Linked>
  )
  return (
    <Section id="came" aria-labelledby="came-title">
      <SectionTitle id="came-title">
        {count > 0 ? t("proposal.combines", { count }) : t("proposal.nav.came")}
      </SectionTitle>
      {replaced.length > 0 && (
        <>
          <Line>
            {combined.replaced.length > 0
              ? t("proposal.came.rewrote")
              : t("proposal.came.one", {
                  bill: formatBillId(replaced[0].to),
                  from: replaced
                    .map(({ bill }) => formatBillId(bill))
                    .join(", ")
                })}{" "}
            {hasTexts && (
              <DottedInternal href="#text">
                {t("proposal.came.see_text")}
              </DottedInternal>
            )}
          </Line>
          {list(replaced)}
        </>
      )}
      {attached.length > 0 && (
        <>
          <Line>
            {t("proposal.came.attached", {
              count: attached.length,
              bill: formatBillId(attached[0].to)
            })}
          </Line>
          {list(attached)}
        </>
      )}
      {texts.length > 0 && (
        <>
          <Line>{t("proposal.came.texts", { count: texts.length })}</Line>
          {list(texts)}
        </>
      )}
      <Method>{t("proposal.came.who")}</Method>
    </Section>
  )
}

/** Where MAPLE read a mistake in the record another way, and why. */
function Corrected({ corrections }: Pick<ProposalPageProps, "corrections">) {
  const { t } = useTranslation("issues")
  return (
    <>
      {corrections.map(({ bill, line, means, why }) => (
        <div key={bill}>
          <Part as="h3">{t("proposal.correction.title")}</Part>
          <Line>
            {t("proposal.correction.what", {
              bill: formatBillId(bill),
              line,
              means: formatBillId(means)
            })}{" "}
            {why}
          </Line>
          <Small>{t("proposal.correction.who")}</Small>
        </div>
      ))}
    </>
  )
}

/** Why its bills are one proposal, and which bills like them are not. */
function WhyOne({
  title,
  court,
  bills,
  id,
  apart,
  texts
}: Pick<ProposalPageProps, "court" | "id" | "bills" | "apart" | "texts"> & {
  title: string
}) {
  const { t } = useTranslation("issues")
  return (
    <Section id="why" aria-labelledby="why-title">
      <SectionTitle id="why-title">{title}</SectionTitle>
      {bills.length > 1 && (
        <Line>{t("proposal.why.same", { count: bills.length })}</Line>
      )}
      {texts.some(pair => pair.same) && (
        <Line>
          <CompareLinks court={court} id={id} texts={texts} />
        </Line>
      )}
      {apart.map(({ bill, by, checked, why }) => (
        <div key={bill}>
          <Part as="h3">
            {t("proposal.why.apart", { bill: formatBillId(bill) })}
          </Part>
          <Line>
            {why}{" "}
            <DottedInternal href={proposalHref(court, bill)}>
              {t("proposal.see", { bill: formatBillId(bill) })}
            </DottedInternal>
          </Line>
          <Small>
            {t(
              by === "person"
                ? "proposal.why.by_person"
                : checked
                ? "proposal.why.by_ai_checked"
                : "proposal.why.by_ai"
            )}
          </Small>
        </div>
      ))}
      <Method>{t("proposal.why.rule")}</Method>
    </Section>
  )
}

/**
 * A proposal's page: the bills with one text (functions/src/shared/proposals).
 *
 * At its head, what it is called, where each of its bills stands and what a
 * reader can do about it. Then what it would do, what the Legislature combined
 * in it, how it moved, the votes on it, what people said, and the record behind
 * all of that. Each section gives its facts first and folds how they were read
 * under them.
 */
export function ProposalPage({
  court,
  id,
  title,
  bills,
  now,
  petition,
  parts,
  came,
  went,
  corrections,
  numbers,
  combined,
  differences,
  apart,
  record,
  labels,
  summary,
  journey,
  chart,
  hearings,
  hearingsListed,
  votes,
  reports,
  synthesis,
  texts,
  conference,
  biggerBills,
  testimony,
  testimonyListed,
  neighbors
}: ProposalPageProps) {
  const { t, i18n } = useTranslation("issues")
  const { lobbyingTable, formLetterGroups } = useFlags()
  useLanding()
  const partName = usePartName()
  const [worded, setWorded] = useState(false)
  const letters = formLetterGroups ? sendersOf(testimony) : null
  const name = proposalTitle({ id, title })
  const carrier = { court, id: now.fate.id }
  const carried = formatBillId(carrier.id)
  const { stage, end } = now.fate
  const standing = standingOf(stage, end)
  // What did not become law ends with its session.
  const over = sessionOver(court)
  const dead = over && standing !== "law" && standing !== "petition"
  const asked = petition && questionWords(t, petition)
  // One the Legislature is done with, whatever its session.
  const petitionOver =
    petition !== null &&
    ["rejected", "notOnBallot", "noResult"].includes(petition.standing)
  const movedOn = !bills.some(bill => bill.id === carrier.id)
  // Its full name is in the record's box; after that it is "the committee".
  const sole = soleCommittee(record)
  const soleCode = record.hearings[0]?.code
  const isSole = ({
    code,
    name
  }: {
    code?: string | null
    name: string | null
  }) => sole !== null && (name === sole || (!!code && code === soleCode))
  const combines = combined.replaced.length + combined.attached.length
  const moved = texts.filter(pair => !pair.same)
  // The picture shows each move from number to number, so the steps leave
  // those out until every step is asked for.
  const drawn = chart !== null && chart.ties.length > 0
  const steps =
    worded || !drawn ? journey : journey.filter(step => step.kind !== "moved")
  const heldDays = hearings.flatMap(({ held, startsAt }) =>
    held && startsAt
      ? DateTime.fromMillis(startsAt, { zone: timeZone }).toISODate() ?? []
      : []
  )
  // The testimony on what came before, by proposal.
  const earlier = came.filter(
    ({ testimony, proposal }, i) =>
      testimony > 0 && came.findIndex(c => c.proposal.id === proposal.id) === i
  )
  // A bill by itself, told apart from none, has nothing to explain.
  const explained = bills.length > 1 || apart.length > 0
  const nameOfWhy = t(
    bills.length > 1 ? "proposal.nav.why" : "proposal.nav.why_alone"
  )
  // What a reader can do about it. For one bill that has it still, the button
  // says it all.
  const yours =
    petition && petition.standing !== "before"
      ? `thread.your_petition.${petition.standing}`
      : dead
      ? // The Governor can sign a bill for some days after the end.
        ["passedBoth", "conference", "toGovernor"].includes(stage)
        ? "thread.your_over_passed"
        : "thread.your_over"
      : standing === "law" || standing === "aside"
      ? `thread.your_${standing}`
      : movedOn
      ? "proposal.your_moved"
      : bills.length > 1
      ? "proposal.your_one_of"
      : null
  // Each term is explained once on the page.
  const seen = new Set<string>()
  // Its sub-issues are all equal, so the trail goes no further than what they
  // have in common; the page lists them.
  const [first, ...others] = parts
  const issue =
    first && others.every(part => part.issue === first.issue)
      ? first.issue
      : null
  const sections: [string, number | null][] = [
    ...(summary ? [["summary", null] as [string, null]] : []),
    ...(differences.length > 0
      ? [["differences", null] as [string, null]]
      : []),
    ...(came.length > 0 ? [["came", came.length] as [string, number]] : []),
    ["path", null],
    ...(biggerBills.length > 0 ? [["bigger", null] as [string, null]] : []),
    [
      "votes",
      votes.filter(v => !v.onAmendment).length +
        reports.filter(r => r.votes.length > 0).length || null
    ],
    ["testimony", testimonyListed ? testimony.length || null : null],
    ...(synthesis ? [["said", null] as [string, null]] : []),
    ...(hearings.length > 0 || !hearingsListed
      ? [["hearing", null] as [string, null]]
      : []),
    ...(moved.length > 0 ? [["text", null] as [string, null]] : []),
    ...(lobbyingTable ? [["lobbying", null] as [string, null]] : []),
    ...(explained ? [["why", null] as [string, null]] : [])
  ]
  return (
    <PageColumn>
      <Trail
        court={court}
        topic={issue && issueOf(issue).topic}
        issue={
          issue ? { id: issue, name: t(`catalog.issues.${issue}`) } : undefined
        }
        part={
          issue && others.length === 0
            ? {
                id: first.id,
                name: partName(issue, first.id, first.name)
              }
            : undefined
        }
      />
      <Top as="header">
        <div>
          <Eyebrow>
            {t("thread.eyebrow", { session: sessionYears(court) })}
          </Eyebrow>
          <Title>{name}</Title>
          <Labels labels={labels} />
          {combines > 0 && (
            <Line>
              <DottedInternal href="#came">
                {t("proposal.combines", { count: combines })}
              </DottedInternal>
            </Line>
          )}
          <StandingTrack stage={stage} end={end} over={over} />
          {(movedOn || (bills.length > 1 && !allAlike(bills))) && (
            <Small>{t("proposal.track", { bill: carried })}</Small>
          )}
          <Statuses aria-label={t("proposal.statuses")}>
            {bills.map(bill => (
              <BillStands
                key={bill.id}
                court={court}
                bill={bill}
                went={went.filter(({ bill: from }) => from === bill.id)}
                over={over}
                alone={bills.length === 1}
                words={
                  petition?.standing === "approved" && bill.id === bills[0].id
                    ? t(lawByVotersWords)
                    : undefined
                }
              />
            ))}
          </Statuses>
          {asked && <Line>{asked}</Line>}
          {petition?.standing === "noResult" && (
            <Line>{t(petitionUnknownWords)}</Line>
          )}
        </div>
        <Testify aria-labelledby="testify-title">
          <h2 id="testify-title">{t("hearing.your.title")}</h2>
          {yours &&
            t(yours, {
              bill: carried,
              year: petition?.year,
              session: sessionYears(court),
              ended: lastDayOf(court)
                ?.setLocale(i18n.language)
                .toLocaleString(DateTime.DATE_FULL)
            })}
          {standing !== "law" && !dead && !petitionOver && (
            <div>
              <Primary href={testifyHref(carrier)}>
                {t("hearing.write", { bill: carried })}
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
              court,
              billId: id,
              title,
              own: bills.map(bill => bill.id),
              billIds: numbers
            }}
          />
          {/* It was written from many bills, so a reader who came for one may
              want the rest of its subject more than this bill. */}
          {combines > 0 && parts.length > 0 && !over && (
            <FollowSubjects>
              {t("proposal.follow_subjects.lead", { count: parts.length })}
              <ul>
                {parts.map(part => (
                  <li key={part.id}>
                    <a
                      href={`${partHref(
                        court,
                        part.issue,
                        part.id
                      )}#${FOLLOW_PLACE}`}
                    >
                      {t("proposal.follow_subjects.one", {
                        name: partName(part.issue, part.id, part.name)
                      })}
                    </a>
                  </li>
                ))}
              </ul>
            </FollowSubjects>
          )}
        </Testify>
      </Top>
      {conference && (
        <ConferenceCallout
          conference={conference}
          of="thread"
          done={["toGovernor", "law"].includes(stage)}
        />
      )}
      <ProposalRecord
        court={court}
        parts={parts}
        billId={id}
        name={name}
        title={title}
        record={record}
        labels={labels}
      />
      <Beside className={conference ? "mt-4" : undefined}>
        <SectionMenu
          parts={sections}
          nameOf={section =>
            section === "came" && combines > 0
              ? t("proposal.nav.combines")
              : section === "came"
              ? t("proposal.nav.came")
              : section === "why"
              ? nameOfWhy
              : undefined
          }
        />
        <div>
          {summary && (
            <Section id="summary" aria-labelledby="summary-title">
              <SectionTitle id="summary-title">
                {t("thread.nav.summary")}
              </SectionTitle>
              <Summary>{summary.text}</Summary>
              <Small>
                {t(
                  bills.some(bill => bill.id === summary.billId)
                    ? "proposal.summary.of_own"
                    : "proposal.summary.of_earlier",
                  {
                    bill: formatBillId(summary.billId),
                    now: formatBillId(bills[0].id)
                  }
                )}{" "}
                {t("thread.summary.ai")}{" "}
                <DottedInternal href="/about/how-maple-uses-ai">
                  {t("thread.summary.ai_link")}
                </DottedInternal>
              </Small>
            </Section>
          )}
          {differences.length > 0 && (
            <Differences
              court={court}
              id={id}
              bills={bills}
              differences={differences}
              texts={texts}
              over={over}
            />
          )}
          {came.length > 0 && (
            <CameFromSection
              court={court}
              came={came}
              combined={combined}
              hasTexts={moved.length > 0}
            />
          )}
          <Section id="path" aria-labelledby="path-title">
            <SectionTitle id="path-title">{t("thread.nav.path")}</SectionTitle>
            {drawn ? (
              <LineagePicture
                chart={chart}
                court={court}
                carriedBy={carrier.id}
                hearingDays={heldDays}
              />
            ) : (
              <Line>
                {t("proposal.path.not_moved", { count: bills.length })}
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
                      court={court}
                      worded={worded}
                      seen={seen}
                    />
                  ))}
                </Steps>
              </>
            ) : (
              <Line>{t("thread.path.no_steps")}</Line>
            )}
            <Corrected corrections={corrections} />
            <Method>
              {t("proposal.path.lead")} {t("thread.path.note")}
            </Method>
          </Section>
          {biggerBills.map((found, i) => (
            <InBiggerBill
              key={found.bill.key}
              id={i > 0 ? `bigger-${i + 1}` : undefined}
              found={found}
              issueId={first?.issue ?? ""}
              carrier={bills[0].id}
            />
          ))}
          <Votes votes={votes} reports={reports} isSole={isSole} />
          <Section id="testimony" aria-labelledby="testimony-title">
            <SectionTitle id="testimony-title">
              {t("hearing.testimony.title")}
            </SectionTitle>
            {!testimonyListed ? (
              <Line>{t("hearing.testimony.unread")}</Line>
            ) : testimony.length === 0 ? (
              <Line>
                {t(
                  earlier.length > 0
                    ? "proposal.testimony.none_here"
                    : "thread.testimony.none"
                )}
              </Line>
            ) : (
              <>
                {letters && (
                  <Line>
                    <LetterSummary
                      letters={
                        foldLetters(testimony).filter(e => e.sent).length
                      }
                      sentBy={letters.sentBy}
                      atLeast={letters.atLeast}
                    />
                  </Line>
                )}
                <Entries entries={testimony} />
                <Method>{t("proposal.testimony.lead")}</Method>
              </>
            )}
            {earlier.length > 0 && (
              <Line>
                {t("proposal.testimony.earlier")}{" "}
                {earlier.map(({ bill, proposal, testimony }, i) => (
                  <span key={proposal.id}>
                    {i > 0 && ", "}
                    <DottedInternal
                      href={`${proposalHref(court, proposal.id)}#testimony`}
                    >
                      {formatBillId(bill)}
                    </DottedInternal>{" "}
                    ({testimony})
                  </span>
                ))}
              </Line>
            )}
          </Section>
          {synthesis && (
            <ThreadSynthesis
              record={synthesis.record}
              eventId={synthesis.eventId}
            />
          )}
          {(hearings.length > 0 || !hearingsListed) && (
            <Section id="hearing" aria-labelledby="hearing-title">
              <SectionTitle id="hearing-title">
                {t("thread.nav.hearing")}
              </SectionTitle>
              {!hearingsListed && <Line>{t("proposal.hearing.unread")}</Line>}
              {hearings.map((hearing, i) => {
                const date = hearing.startsAt
                  ? formatDate(
                      DateTime.fromMillis(hearing.startsAt, {
                        zone: timeZone
                      }),
                      i18n.language,
                      DateTime.DATE_MED
                    )
                  : null
                const byIt = isSole({ name: hearing.committeeName })
                return (
                  <div key={hearing.id} className={i > 0 ? "mt-4" : undefined}>
                    <Line>
                      {[
                        !byIt && hearing.committeeName,
                        date,
                        t(
                          `proposal.hearing.${
                            hearing.held ? "heard" : "to_be_heard"
                          }${byIt ? "_by_it" : ""}`,
                          { bills: billList(hearing.bills) }
                        )
                      ]
                        .filter(Boolean)
                        .join(" · ")}{" "}
                      <DottedInternal href={maple.hearing(hearing)}>
                        {t("heard.link")}
                      </DottedInternal>
                    </Line>
                    {hearing.transcripts.length > 0 ? (
                      <HearingSearch
                        hearing={hearing}
                        inputId={
                          i > 0 ? `said-${hearing.eventId}` : "thread-said"
                        }
                        suggestions={hearing.bills
                          .slice(0, 4)
                          .map(bill => bill.replace(/\D/g, ""))}
                      />
                    ) : (
                      hearing.held && (
                        <Line>{t("thread.hearing.no_transcript")}</Line>
                      )
                    )}
                  </div>
                )
              })}
            </Section>
          )}
          {moved.length > 0 && (
            <Section id="text" aria-labelledby="text-title">
              <SectionTitle id="text-title">
                {t("thread.nav.text")}
              </SectionTitle>
              <VoteList aria-label={t("thread.nav.text")}>
                {moved.map(pair => {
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
                          href={compareHref(court, id, pair.from, pair.to)}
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
              court={court}
              ids={[...bills.map(b => b.id), ...came.map(c => c.bill)]}
            />
          )}
          {explained && (
            <WhyOne
              title={nameOfWhy}
              court={court}
              id={id}
              bills={bills}
              apart={apart}
              // The table of what differs has the links where there is one.
              texts={differences.length > 0 ? [] : texts}
            />
          )}
          {neighbors.map(({ part, proposals }) => (
            <Section
              key={`${part.issue} ${part.id}`}
              aria-labelledby={`others-${part.id}`}
            >
              <SectionTitle id={`others-${part.id}`}>
                {t("thread.others.in_sub_issue", {
                  subIssue: partName(part.issue, part.id, part.name)
                })}
              </SectionTitle>
              {proposals.length > 0 && (
                <Others>
                  {proposals.map(other => (
                    <li key={other.id}>
                      <DottedInternal href={proposalHref(court, other.id)}>
                        {proposalTitle(other)}
                      </DottedInternal>
                      <span>
                        {fatesOf(t, i18n.language, other.bills, over)}
                      </span>
                    </li>
                  ))}
                </Others>
              )}
              <Line>
                <DottedInternal href={partHref(court, part.issue, part.id)}>
                  {t("proposal.all_in_sub_issue")}
                </DottedInternal>
              </Line>
            </Section>
          ))}
        </div>
      </Beside>
    </PageColumn>
  )
}

/** What a proposal is called: a short form of its furthest bill's title. */
export const proposalTitle = ({ id, title }: ProposalRef) =>
  title ? shortTitle(title) : formatBillId(id)
