import { useTranslation } from "next-i18next"
import { useMemo } from "react"
import styled from "styled-components"
import { formatHistoryDate } from "components/bill/v2/dates"
import { Bill } from "components/db"
import { formatBillId } from "components/formatting"
import { billStage, BillStage, STEPS } from "./data/billStage"

/** What the history says about a bill now, shown under its tracker. */
const STATUS_LINES = [
  "sentToStudy",
  "adverseReport",
  "placedOnFile",
  "vetoed",
  "deadAtDissolution",
  "inConference"
]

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
  const label =
    stage.step < 0
      ? t("record.stage.filed")
      : t(`record.stage.${STEPS[stage.step]}`, {
          first: stage.origin,
          second: stage.other
        })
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
export function BillStanding({ bill }: { bill: Pick<Bill, "id" | "history"> }) {
  const { t } = useTranslation("legislators")
  const stage = useMemo(() => billStage(bill), [bill])
  return (
    <Standing>
      <StageTracker stage={stage} />
      {stage.continuedAs ? (
        <div className="line">
          {t("record.bills.continuedAs", {
            bill: formatBillId(stage.continuedAs)
          })}
        </div>
      ) : (
        stage.status &&
        STATUS_LINES.includes(stage.status) && (
          <div className="line" style={{ fontWeight: 700 }}>
            {t(`record.bills.status.${stage.status}`, {
              bill: stage.studyOrder ? formatBillId(stage.studyOrder) : ""
            })}
          </div>
        )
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
