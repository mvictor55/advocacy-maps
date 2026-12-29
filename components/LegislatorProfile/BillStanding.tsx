import { useTranslation } from "next-i18next"
import { useMemo } from "react"
import styled from "styled-components"
import {
  adoptedWords,
  aliveAsWords,
  continuesAs,
  passedBy,
  recordedAs,
  stageWords
} from "components/bill/statusWords"
import { formatHistoryDate } from "components/bill/v2/dates"
import { formatBillId } from "components/formatting"
import { sessionOver } from "components/issues/session"
import { Internal, maple } from "components/links"
import { BILL_PAGE_STATES, LEGISLATOR_STEPS } from "functions/src/shared"
import { billStage, BillStage, StagedBill, STEPS } from "./data/billStage"

/** What the history says about a bill now, shown under its tracker. */
const STATUS_LINES = [
  "sentToStudy",
  "adverseReport",
  "placedOnFile",
  "vetoed",
  "deadAtDissolution",
  "inConference"
] as const
type StatusLine = (typeof STATUS_LINES)[number]
const isStatusLine = (status: string | undefined): status is StatusLine =>
  STATUS_LINES.includes(status as StatusLine)

const Tracker = styled.div`
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 3px;
  margin: 6px 0 4px;
  max-width: 260px;

  span {
    height: 6px;
    border-radius: 999px;
    background: #d1d6e7;
  }

  span.on {
    background: #1a3185;
  }
`

const Standing = styled.div`
  font-size: 0.8125rem;
  color: #475569;

  .stage {
    font-weight: 700;
    color: #0b0a3e;
  }

  .line {
    margin-top: 2px;
    overflow-wrap: anywhere;
  }
`

/** Six steps from committee to law, filled as far as the bill has got. */
export function StageTracker({ stage }: { stage: BillStage }) {
  const { t } = useTranslation("legislators")
  const step = STEPS[stage.step]
  // One chamber's vote is named by the chamber; the second's means both
  // have passed it.
  const label =
    step === undefined
      ? t(stageWords("filed"))
      : step === "passedFirst"
      ? passedBy(t, stage.origin)
      : t(stageWords(LEGISLATOR_STEPS[step]))
  return (
    <>
      <Tracker
        role="img"
        aria-label={t("record.stage.aria", {
          step: stage.step + 1,
          total: STEPS.length,
          label
        })}
      >
        {STEPS.map((s, i) => (
          <span key={s} className={i <= stage.step ? "on" : undefined} />
        ))}
      </Tracker>
      <div className="stage">{label}</div>
    </>
  )
}

/**
 * Where a bill stands: the tracker, what the history says became of it, and
 * its latest action quoted as the Legislature wrote it.
 */
export function BillStanding({
  bill,
  alive
}: {
  bill: StagedBill
  /** Where the bill was set aside and its proposal was not, the number the
   * proposal goes on under. */
  alive?: { court: number; id: string }
}) {
  const { t } = useTranslation("legislators")
  const stage = useMemo(() => billStage(bill), [bill])
  return (
    <Standing>
      {stage.order ? (
        // An order is filed and then adopted, as its own page says.
        <div className="stage">
          {t(stage.order.adopted ? adoptedWords : stageWords("filed"))}
        </div>
      ) : stage.recordedAs ? (
        // Not a bill: an amendment, say. Its own page says the same.
        <div className="stage">{recordedAs(t, stage.recordedAs)}</div>
      ) : stage.petition ? (
        <div className="stage">{t(stageWords(stage.petition))}</div>
      ) : (
        <StageTracker stage={stage} />
      )}
      {stage.continuedAs ? (
        <div className="line">
          {continuesAs(t, formatBillId(stage.continuedAs))}
        </div>
      ) : (
        isStatusLine(stage.status) && (
          <div className="line" style={{ fontWeight: 700 }}>
            {[
              t(stageWords(BILL_PAGE_STATES[stage.status])),
              stage.studyOrder && formatBillId(stage.studyOrder)
            ]
              .filter(Boolean)
              .join(" · ")}
          </div>
        )
      )}
      {alive && (
        <div className="line" style={{ fontWeight: 700 }}>
          <Internal href={maple.bill(alive)}>
            {aliveAsWords(t, formatBillId(alive.id), sessionOver(alive.court))}
          </Internal>
        </div>
      )}
      {stage.latestAction && (
        <div className="line">
          {t("record.bills.latestAction", {
            date: formatHistoryDate(stage.latestAction.date),
            action: stage.latestAction.text
          })}
        </div>
      )}
    </Standing>
  )
}
