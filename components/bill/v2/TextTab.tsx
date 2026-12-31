import { SmartDisclaimer } from "components/bill/SmartDisclaimer"
import { SoftSmartTag } from "components/bill/Summary"
import { Button, Modal } from "components/bootstrap"
import { Bill } from "components/db"
import * as links from "components/links"
import { currentBallotInitiativeCommittee } from "functions/src/shared"
import { useTranslation } from "next-i18next"
import { useState } from "react"
import styled from "styled-components"
import { Muted, PanelSection, SourceNote } from "./SourceNote"

const Prose = styled.div`
  white-space: pre-wrap;
  color: var(--maple-text-body);
`

const Clamped = styled(Prose)<{ $open: boolean }>`
  max-height: ${p => (p.$open ? "none" : "24rem")};
  overflow: hidden;
  position: relative;
  font-size: 0.95rem;

  ${p =>
    !p.$open &&
    `&::after {
      content: "";
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 4rem;
      background: linear-gradient(transparent, var(--maple-surface-base));
    }`}
`

/* The topic tags bring their own spacing (SoftSmartTag); the row pulls
   back by it so the first tag lines up with the text above. */
const Topics = styled.div`
  display: flex;
  flex-wrap: wrap;
  margin: 0 -0.25rem;
`

const BALLOT_SUMMARY_CHAR_LIMIT = 1000

/**
 * The AI summary and the topics. Also the first thing on the Overview, as on
 * the page this one replaces, which opens with the summary. The topics are
 * left out (`topics`) where the bill's issue stands in for them
 * (keepsTopicTags in components/issues/threadOfBill.ts).
 */
export function SummaryPanel({
  bill,
  topics = true
}: {
  bill: Bill
  topics?: boolean
}) {
  const { t } = useTranslation("billPage")
  const [showFullSummary, setShowFullSummary] = useState(false)
  const isBallotMeasure =
    bill.currentCommittee?.id === currentBallotInitiativeCommittee
  const summary = bill.summary

  return (
    <PanelSection title={t("text.summaryTitle")} id="summary">
      {summary ? (
        <>
          {!isBallotMeasure && <SmartDisclaimer tags={topics} />}
          {isBallotMeasure && summary.length > BALLOT_SUMMARY_CHAR_LIMIT ? (
            <Prose>
              {summary.slice(0, BALLOT_SUMMARY_CHAR_LIMIT)}…{" "}
              <Button
                variant="link"
                className="p-0 align-baseline"
                onClick={() => setShowFullSummary(true)}
              >
                {t("text.viewFullSummary")}
              </Button>
              <Modal
                show={showFullSummary}
                onHide={() => setShowFullSummary(false)}
                size="lg"
              >
                <Modal.Header closeButton>
                  <Modal.Title>{bill.id}</Modal.Title>
                </Modal.Header>
                <Modal.Body className="bg-white">
                  <Prose>{summary}</Prose>
                </Modal.Body>
              </Modal>
            </Prose>
          ) : (
            <Prose>{summary}</Prose>
          )}
        </>
      ) : (
        <Muted>{t("text.noSummary")}</Muted>
      )}
      {topics && bill.topics && bill.topics.length > 0 && (
        <div className="mt-3">
          <div className="fw-semibold small mb-1">{t("text.topics")}</div>
          <Topics>
            {bill.topics.map(topic => (
              // The site's topic tag, as on the page this one replaces: it
              // opens the bills on that topic in a new tab.
              <SoftSmartTag key={topic.topic} topic={topic} />
            ))}
          </Topics>
        </div>
      )}
      {topics
        ? (summary || bill.topics?.length) && (
            <SourceNote>{t("source.ai")}</SourceNote>
          )
        : // Over any other summary the disclaimer says it already.
          summary &&
          isBallotMeasure && <SourceNote>{t("source.aiSummary")}</SourceNote>}
    </PanelSection>
  )
}

/** Whether the bill has an AI summary or topics to show; a summary, where
 * the topics are left out. */
export const hasSummary = (bill: Bill, topics = true) =>
  Boolean(bill.summary || (topics && bill.topics?.length))

/**
 * The AI summary and topics, then the bill text as filed. The text MAPLE
 * holds can predate amendments, so it is labeled as filed and the current
 * text is linked on malegislature.gov. On the long page the summary is with
 * the Overview at the top, so `summary` leaves it out here.
 */
export function TextTab({
  bill,
  summary = true,
  topics = true
}: {
  bill: Bill
  summary?: boolean
  /** Whether the summary shows the bill's topics (SummaryPanel). */
  topics?: boolean
}) {
  const { t } = useTranslation("billPage")
  const [showFullText, setShowFullText] = useState(false)
  const text = bill.content?.DocumentText
  const legislatureUrl = `https://malegislature.gov/Bills/${bill.court}/${bill.id}`

  return (
    <>
      {summary && <SummaryPanel bill={bill} topics={topics} />}

      <PanelSection title={t("text.textTitle")} id="text">
        <Muted className="small mb-2">{t("text.textNote")}</Muted>
        <p className="small mb-3 d-flex flex-wrap gap-3">
          <links.External href={legislatureUrl}>
            {t("text.currentText")}
          </links.External>
          <links.External href={links.billPdfUrl(bill.court, bill.id)}>
            {t("text.pdf")}
          </links.External>
        </p>
        {text ? (
          <>
            <Clamped $open={showFullText}>{text}</Clamped>
            <Button
              variant="link"
              className="p-0 mt-2"
              aria-expanded={showFullText}
              onClick={() => setShowFullText(v => !v)}
            >
              {t(showFullText ? "text.showLess" : "text.showFull")}
            </Button>
          </>
        ) : (
          <Muted>{t("text.noText")}</Muted>
        )}
        <SourceNote>{t("source.legislature")}</SourceNote>
      </PanelSection>
    </>
  )
}
