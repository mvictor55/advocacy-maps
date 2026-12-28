import { absenceSentences } from "components/bill/absence"
import {
  adoptedWords,
  approvedOn,
  atCommittee,
  conferenceSince,
  continuesAs,
  inPartWords,
  lawByVotersWords,
  passedBy,
  petitionUnknownWords,
  questionWords,
  recordedAs,
  secondCommittee,
  sentBackAmended,
  stageWords,
  voteWords
} from "components/bill/statusWords"
import {
  floorBranch,
  Milestone,
  Status,
  WhereItStands as Stands,
  whereAnOrderStands,
  whereItStands
} from "components/bill/whereItStands"
import { OverlayTrigger, Tooltip } from "components/bootstrap"
import { Bill } from "components/db"
import { useBillTracker } from "components/db/useBillStatus"
import { useFlags } from "components/featureFlags"
import { formatBillId } from "components/formatting"
import { External, Internal, maple } from "components/links"
import Link from "next/link"
import { useTranslation } from "next-i18next"
import { ReactNode, useMemo, useState } from "react"
import styled from "styled-components"
import {
  BILL_PAGE_STATES,
  BILL_PAGE_STEPS,
  BILL_TRACKER_STAGES
} from "functions/src/shared"
import {
  formatHistoryDate,
  hearingIsoDate,
  todayInMassachusetts
} from "./dates"
import { documentKind } from "./documentKind"
import { useBallotRecord } from "./ballotRecord"
import { hearingDatesFromHistory } from "./hearingHistory"
import { PanelSection, SourceNote } from "./SourceNote"
import { Term, TermKey } from "./Term"
import { BillHearing } from "./useBillHearings"
import { useBillUrlState } from "./useBillUrlState"

const Steps = styled.ol`
  list-style: none;
  margin: 0;
  padding: 0;
  position: relative;

  li {
    display: grid;
    grid-template-columns: 1.25rem minmax(0, 1fr);
    column-gap: 0.75rem;
    padding: 0.35rem 0;
    position: relative;
  }

  li::before {
    content: "";
    grid-column: 1;
    justify-self: center;
    width: 0.75rem;
    height: 0.75rem;
    margin-top: 0.3rem;
    border-radius: 50%;
    border: 2px solid var(--maple-border-default);
    background: var(--maple-surface-base);
    z-index: 1;
  }

  li.done::before {
    background: var(--maple-brand-primary);
    border-color: var(--maple-brand-primary);
  }

  li.current::before {
    box-shadow: 0 0 0 3px var(--maple-surface-accent-strong);
  }

  li.dead.current::before {
    background: var(--maple-text-muted);
    border-color: var(--maple-text-muted);
  }

  li + li::after {
    content: "";
    position: absolute;
    left: calc(0.625rem - 1px);
    top: -0.6rem;
    height: 1rem;
    border-left: 2px solid var(--maple-border-default);
  }

  li.done + li.done::after {
    border-left-color: var(--maple-brand-primary);
  }

  .name {
    color: var(--maple-text-body);
  }

  li.done .name,
  li.current .name {
    color: var(--maple-text-strong);
  }

  li.current .name {
    font-weight: 600;
  }

  .date {
    color: var(--maple-text-muted);
    font-size: 0.875rem;
    margin-left: 0.5rem;
    white-space: nowrap;
  }

  .note {
    grid-column: 2;
    font-size: 0.875rem;
    color: var(--maple-text-muted);
  }

  @media (max-width: 575.98px) {
    li {
      padding: 0.2rem 0;
    }

    .date {
      display: block;
      margin-left: 0;
    }
  }
`

/** At phone width the steps not yet reached fold behind one line that
 * opens on a tap; on wider screens every step is shown. */
const Folded = styled.div`
  .fold-toggle {
    display: none;
    background: none;
    border: 0;
    padding: 0.35rem 0 0.35rem 2rem;
    font-size: 0.875rem;
    color: var(--maple-text-body);
    text-align: left;
  }

  .fold-toggle::before {
    content: "▸ ";
    color: var(--maple-text-muted);
  }

  @media (max-width: 575.98px) {
    .fold-toggle {
      display: block;
    }

    &:not(.open) .fold-steps {
      display: none;
    }
  }
`

const StatusLine = styled.p`
  margin: var(--maple-space-md) 0 0;
  padding-top: var(--maple-space-sm);
  border-top: 1px solid var(--maple-surface-border);
  color: var(--maple-text-strong);
  font-weight: 600;

  small {
    display: block;
    font-weight: 400;
    color: var(--maple-text-muted);
  }
`

const Hint = styled.span`
  .tap {
    display: none;
  }

  @media (hover: none) {
    .tap {
      display: inline;
    }

    .hover {
      display: none;
    }
  }
`

/** How a step shows the Legislature's own wording: under a pointer, or at a
 * tap where there is none to hover with. */
function HowToSeeWording() {
  const { t } = useTranslation("billPage")
  return (
    <Hint>
      <span className="hover">{t("stands.hoverForWording")}</span>
      <span className="tap">{t("stands.tapForWording")}</span>
    </Hint>
  )
}

/** Wraps `children` in a tooltip holding the Legislature's own wording. */
function RawLine({
  action,
  children
}: {
  action: string | undefined
  children: ReactNode
}) {
  const { t } = useTranslation("billPage")
  if (!action) return <>{children}</>
  return (
    <OverlayTrigger
      placement="top"
      overlay={
        <Tooltip id={`raw-${action.slice(0, 24)}`}>
          {t("stands.recordedAs")} {action}
        </Tooltip>
      }
    >
      <span tabIndex={0}>{children}</span>
    </OverlayTrigger>
  )
}

/** The status label with its term, where it has one, and the Legislature's own
 * wording of it. */
function StatusLabel({ status, court }: { status: Status; court: number }) {
  const { t } = useTranslation("billPage")
  const words = t(stageWords(BILL_PAGE_STATES[status.key]))
  const number = status.billId ? formatBillId(status.billId) : ""
  const bill = status.billId ? (
    <Internal href={maple.bill({ court, id: status.billId })}>
      {number}
    </Internal>
  ) : null
  const recorded = status.action
  switch (status.key) {
    case "law":
      return (
        <RawLine action={recorded}>
          {words}
          {status.chapter && !status.byVoters && `, ${status.chapter}`}
          {status.inPart && ` (${t(inPartWords)})`}
        </RawLine>
      )
    case "supersededBy": {
      // "Continues as H.4746", the number a link.
      const [before, after = ""] = continuesAs(t, number).split(number)
      return (
        <>
          {before}
          {bill}
          {after}{" "}
          <small>
            (
            <Term id="newDraft" recorded={recorded}>
              {t("terms.newDraft.term")}
            </Term>
            )
          </small>
        </>
      )
    }
    case "sentToStudy":
      return (
        <>
          <Term id="studyOrder" recorded={recorded} step={words}>
            {words}
          </Term>
          {bill && <> · {bill}</>}
        </>
      )
    case "placedOnFile":
      return (
        <Term id="placedOnFile" recorded={recorded} step={words}>
          {words}
        </Term>
      )
    case "returnedWithAmendment":
      return <RawLine action={recorded}>{t(sentBackAmended)}</RawLine>
    case "inConference":
      return (
        <Term id="conferenceCommittee" recorded={recorded} step={words}>
          {conferenceSince(t, formatHistoryDate(status.date))}
        </Term>
      )
    default:
      return <RawLine action={recorded}>{words}</RawLine>
  }
}

/** A House bill filed by a legislator (not a committee or a petition):
 * House Rule 27 sets its reporting deadline from the 194th on. */
export function filedByHouseMember(bill: Bill): boolean {
  return bill.id.startsWith("H") && bill.content?.PrimarySponsor?.Type === 1
}

/** What the page knows of the bill's hearing: whether one is on record (a
 * hearing document, one still loading, or a notice in the history), and its
 * day as "YYYY-MM-DD", from the hearing document or else the latest notice. */
export function hearingOnRecord(bill: Bill, hearings?: BillHearing[]) {
  const noticed = hearingDatesFromHistory(bill.history)
  const documents = hearings
    ? hearings.length > 0
    : (bill.hearingIds?.length ?? 0) > 0
  return {
    hasHearing: documents || noticed.length > 0,
    hearingIso:
      hearingIsoDate(hearings?.find(h => h.date)?.date) ?? noticed.slice(-1)[0]
  }
}

const DEAD: ReadonlySet<Status["key"]> = new Set([
  "supersededBy",
  "deadAtDissolution",
  "sentToStudy",
  "placedOnFile",
  "adverseReport",
  "rejectedByVoters",
  "notOnBallot"
])

function stepTerm(m: Milestone): TermKey | undefined {
  switch (m.key) {
    case "reportedOut":
      return "reportedFavorably"
    case "passedFirst":
    case "passedSecond":
      return "engrossed"
    case "toGovernor":
      return "enacted"
    default:
      return undefined
  }
}

/**
 * The milestone strip and the status line, built from the bill's history.
 * Each step keeps the Legislature's own line in a tooltip. Steps that have
 * not happened say so only when the record supports it (see absence.ts).
 */
export function WhereItStandsPanel({
  bill,
  hasHearing,
  hearingDate,
  hearingIso,
  now = new Date()
}: {
  bill: Bill
  /** A hearing is on record (a hearing document or a notice in the history). */
  hasHearing: boolean
  /** The hearing's date, formatted, when known. */
  hearingDate?: string
  /** The hearing's date as "YYYY-MM-DD", for the reporting deadline. */
  hearingIso?: string
  /** For tests: today's date. */
  now?: Date
}) {
  const { t } = useTranslation("billPage")
  const { hrefForTab } = useBillUrlState()
  const [showFolded, setShowFolded] = useState(false)
  const today = todayInMassachusetts(now)
  const ballot = useBallotRecord()
  const stands: Stands = useMemo(
    () =>
      whereItStands(bill.history, bill.id, {
        today,
        hearingDate: hearingIso,
        ballot
      }),
    [bill.history, bill.id, today, hearingIso, ballot]
  )
  const kind = documentKind(bill)
  if (kind === "other") return null
  if (kind === "order") return <OrderPanel bill={bill} />
  const absence = absenceSentences({
    court: bill.court,
    kind,
    stands,
    history: bill.history,
    hasHearing,
    hearingDate: hearingIso,
    filedByHouseMember: filedByHouseMember(bill),
    now
  })
  const dead = stands.status ? DEAD.has(stands.status.key) : false

  // Each chamber's vote is a step of its own here, named by the chamber.
  const stepName = (m: Milestone) =>
    m.key === "passedFirst" || m.key === "passedSecond"
      ? passedBy(t, floorBranch(m.key, stands.origin))
      : m.key === "voted"
      ? t(voteWords(stands.petition!))
      : t(stageWords(BILL_PAGE_STEPS[m.key]))

  // The second committee is told under the step the bill had reached when
  // it was sent there.
  const second = stands.secondCommittee
  const sentFrom = second
    ? stands.milestones
        .filter(m => m.reached && (m.historyIndex ?? -1) <= second.historyIndex)
        .pop()?.key
    : undefined

  const noteFor = (m: Milestone): ReactNode => {
    if (m.key === "heard" && !m.reached) {
      // A hearing still to come, or none on record.
      if (hearingDate) return t("stands.notes.hearing", { date: hearingDate })
      if (absence.hearing) return t(`stands.notes.${absence.hearing}`)
    }
    // A petition's: the special committee that hears it, the question it
    // became, and what MAPLE can't say of it.
    if (m.key === "heard" && stands.petition && m.committee) return m.committee
    if (m.key === "toVoters" && stands.petition) {
      if (stands.status?.key === "noResult")
        return t("stands.notes.ballotUnknown")
      return m.reached ? questionWords(t, stands.petition) : null
    }
    if (m.key === "reportedOut" && !m.reached && absence.committee)
      return t(`stands.notes.${absence.committee}`)
    if (m.key === "passedFirst" && !m.reached && absence.floor)
      return t(`stands.notes.${absence.floor}`)
    if (second && m.key === sentFrom)
      return (
        <RawLine action={second.action}>
          {secondCommittee(t, second.committee)}
        </RawLine>
      )
    return null
  }

  const renderStep = (m: Milestone) => {
    const term = m.reached ? stepTerm(m) : undefined
    const name = (
      <>
        {term ? (
          <Term id={term} recorded={m.action} step={stepName(m)}>
            {stepName(m)}
          </Term>
        ) : (
          stepName(m)
        )}
        {m.reached && m.date && (
          <span className="date">{formatHistoryDate(m.date)}</span>
        )}
      </>
    )
    const note = noteFor(m)
    return (
      <li
        key={m.key}
        className={[
          m.reached ? "done" : "",
          m.key === stands.furthest ? "current" : "",
          dead ? "dead" : ""
        ].join(" ")}
        aria-current={m.key === stands.furthest ? "step" : undefined}
      >
        <span className="name">
          {term ? name : <RawLine action={m.action}>{name}</RawLine>}
          {m.rollCall && (
            <span className="date">
              <Link
                href={`${hrefForTab("history")}&rc=${m.rollCall.id}`}
                shallow
                scroll={false}
              >
                {t("stands.tally", {
                  yeas: m.rollCall.yeas,
                  nays: m.rollCall.nays,
                  number: m.rollCall.number
                })}
              </Link>
            </span>
          )}
        </span>
        {note && <span className="note">{note}</span>}
      </li>
    )
  }

  // The steps up to and including the next one (which carries any absence
  // note) stay in view; the unreached steps after it fold at phone width.
  const lastReached = stands.milestones.reduce(
    (last, m, i) => (m.reached ? i : last),
    0
  )
  // A petition's path is short, and its last steps may be unknown rather than
  // still to come, so it never folds behind "Not yet".
  const foldFrom = stands.petition
    ? stands.milestones.length
    : Math.min(lastReached + 2, stands.milestones.length)
  const shown = stands.milestones.slice(0, foldFrom)
  const folded = stands.milestones.slice(foldFrom)

  return (
    <PanelSection title={t("stands.title")} id="where-it-stands">
      <Steps>{shown.map(renderStep)}</Steps>
      {folded.length > 0 && (
        <Folded className={showFolded ? "open" : undefined}>
          {!showFolded && (
            <button
              type="button"
              className="fold-toggle"
              aria-expanded={false}
              onClick={() => setShowFolded(true)}
            >
              {t("stands.remaining", {
                steps: folded.map(stepName).join(", ")
              })}
            </button>
          )}
          <Steps className="fold-steps">{folded.map(renderStep)}</Steps>
        </Folded>
      )}
      {stands.status && (
        <StatusLine>
          <StatusLabel status={stands.status} court={bill.court} />
          {stands.petition ? (
            <PetitionDetail stands={stands} />
          ) : (
            stands.status.date && (
              <small>{formatHistoryDate(stands.status.date)}</small>
            )
          )}
        </StatusLine>
      )}
      <CheckedByPerson bill={bill} />
      <SourceNote>
        {t("stands.source")} <HowToSeeWording />{" "}
        <Internal href="/learn/legislative-process">
          {t("terms.learnMore")}
        </Internal>
      </SourceNote>
    </PanelSection>
  )
}

/** Where the Secretary of the Commonwealth publishes how the questions of a
 * state election came out. */
const ballotResultsUrl = (year: number) =>
  `https://electionstats.state.ma.us/ballot_questions/search/year_from:${year}/year_to:${year}`

/** Where the official results are worth a look: a vote that was held, or that
 * may have been. */
const VOTED: ReadonlySet<Status["key"]> = new Set([
  "law",
  "rejectedByVoters",
  "noResult"
])

/**
 * Under an initiative petition's status: how the vote came out, as far as the
 * records say. Where they don't, the way to the official results.
 */
function PetitionDetail({
  stands: { petition, status }
}: {
  stands: Pick<Stands, "petition" | "status">
}) {
  const { t } = useTranslation("billPage")
  const { ballotQuestions } = useFlags()
  const ballot = useBallotRecord()
  if (!petition || !status) return null
  const day = formatHistoryDate(status.date)
  const facts = [
    status.byVoters && approvedOn(t, day),
    // The day says which election it was; the number adds which question.
    (!day || petition.question !== null) && questionWords(t, petition),
    status.chapter
  ].filter(Boolean)
  return (
    <>
      {facts.length > 0 && <small>{facts.join(" · ")}</small>}
      {status.key === "noResult" && <small>{t(petitionUnknownWords)}</small>}
      {/* What the Legislature's own line does not say. */}
      {ballot && !status.action && status.key !== "noResult" && (
        <small>{t("stands.petition.fromRecord")}</small>
      )}
      {ballot && !status.action && VOTED.has(status.key) && (
        <small>
          <External href={ballotResultsUrl(ballot.electionYear)}>
            {t("stands.petition.official", { year: ballot.electionYear })}
          </External>
        </small>
      )}
      {ballotQuestions && ballot && (
        <small>
          <Internal href={maple.ballotQuestion({ id: ballot.id })}>
            {t("stands.petition.question")}
          </Internal>
        </small>
      )}
    </>
  )
}

/**
 * The stage a person checked by hand, where the bill's tracker record has
 * one. The Bill Tracker shows that stage in place of its own reading; where
 * "Where it stands" is the one tracker on the page (the `oneBillTracker`
 * flag), it is said here, so it is not lost.
 */
function CheckedByPerson({ bill }: { bill: Bill }) {
  const flags = useFlags()
  // Only where the Bill Tracker would have shown it, and is not shown.
  if (!flags.oneBillTracker || !flags.billTracker) return null
  return <CheckedStage bill={bill} />
}

function CheckedStage({ bill }: { bill: Bill }) {
  const { t } = useTranslation("billPage")
  const { result } = useBillTracker(bill.id, bill.court)
  const stage = result?.label?.status
  if (!stage) return null
  return (
    <SourceNote>
      {t("stands.checkedByPerson", {
        stage: t(stageWords(BILL_TRACKER_STAGES[stage]))
      })}
    </SourceNote>
  )
}

/** An Order's ladder: filed, then adopted. Orders never go to the Governor. */
function OrderPanel({ bill }: { bill: Bill }) {
  const { t } = useTranslation("billPage")
  const { adopted } = whereAnOrderStands(bill.history)
  return (
    <PanelSection title={t("stands.title")} id="where-it-stands">
      <Steps>
        <li
          className={adopted ? "done" : "done current"}
          aria-current={adopted ? undefined : "step"}
        >
          <span className="name">{t(stageWords("filed"))}</span>
        </li>
        <li
          className={adopted ? "done current" : ""}
          aria-current={adopted ? "step" : undefined}
        >
          <span className="name">
            <RawLine action={adopted?.action}>
              {t(adoptedWords)}
              {adopted?.date && (
                <span className="date">{formatHistoryDate(adopted.date)}</span>
              )}
            </RawLine>
          </span>
          {!adopted && (
            <span className="note">{t("stands.notes.orderNotAdopted")}</span>
          )}
        </li>
      </Steps>
      <CheckedByPerson bill={bill} />
      <SourceNote>{t("stands.orderSource")}</SourceNote>
    </PanelSection>
  )
}

/** For the header: the one-line status or furthest step. `hearingIso` is
 * the day of the bill's hearing (hearingOnRecord), so the header and the
 * steps agree on whether it has been heard. */
export function useStandsSummary(
  bill: Bill,
  hearingIso?: string
): {
  text: string
  action?: string
} {
  const { t } = useTranslation("billPage")
  const ballot = useBallotRecord()
  const stands = useMemo(
    () =>
      whereItStands(bill.history, bill.id, {
        hearingDate: hearingIso,
        ballot
      }),
    [bill.history, bill.id, hearingIso, ballot]
  )
  const kind = documentKind(bill)
  if (kind === "order") {
    const { adopted } = whereAnOrderStands(bill.history)
    return adopted
      ? { text: t(adoptedWords), action: adopted.action }
      : { text: t(stageWords("filed")) }
  }
  if (kind === "other") {
    return {
      text: recordedAs(t, bill.content.LegislationTypeName)
    }
  }
  if (stands.status) {
    const s = stands.status
    const words = t(stageWords(BILL_PAGE_STATES[s.key]))
    const text = s.byVoters
      ? t(lawByVotersWords)
      : s.key === "law"
      ? [words, s.chapter].filter(Boolean).join(", ")
      : s.key === "supersededBy" && s.billId
      ? continuesAs(t, formatBillId(s.billId))
      : s.key === "inConference"
      ? conferenceSince(t, formatHistoryDate(s.date))
      : s.key === "returnedWithAmendment"
      ? t(sentBackAmended)
      : words
    return { text, action: s.action }
  }
  const furthest = stands.milestones.find(m => m.key === stands.furthest)
  const committee = stands.milestones.find(m => m.committee)?.committee
  const step =
    stands.furthest === "voted"
      ? "toVoters"
      : // A petition has no step for reaching its committee.
      stands.petition && stands.furthest === "filed"
      ? "inCommittee"
      : BILL_PAGE_STEPS[stands.furthest]
  // One chamber's vote is named by the chamber; the second's means both
  // have passed it.
  const text =
    furthest?.key === "passedFirst"
      ? passedBy(t, floorBranch(furthest.key, stands.origin))
      : (step === "inCommittee" || step === "heard") && committee
      ? atCommittee(t, step, committee)
      : t(stageWords(step))
  return { text, action: furthest?.action }
}
