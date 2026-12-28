import { PROGRESS_STEPS } from "functions/src/shared"
import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { stageWords } from "../bill/statusWords"
import { Section, SectionTitle } from "./IssueDetails"
import { Method } from "./parts"
import type { Progress } from "./progress"

/** The steps, in the order a bill takes them. */
const STEPS = ["heard", "reported", "passedOne", "passedBoth", "law"] as const

const Rows = styled.ol`
  list-style: none;
  max-width: 46rem;
  margin: 1rem 0 0;
  padding: 0;
  display: grid;
  row-gap: 0.75rem;
`

/** A step: its name, then a bar as long as its share of the bills heard,
 * with the count at the bar's end. On a phone the bar sits under the name. */
const Row = styled.li`
  display: grid;
  row-gap: 0.125rem;
  font-size: 0.9375rem;
  line-height: 1.4;
  color: var(--maple-text-body);

  @media (min-width: 36rem) {
    grid-template-columns: 12rem minmax(0, 1fr);
    column-gap: 1rem;
    align-items: center;
  }
`

const Track = styled.span`
  display: flex;
  align-items: center;
  column-gap: 0.5rem;
  min-width: 0;
`

/** Room kept at the bar's end for the count. */
const FIGURE_ROOM = "4.5rem"

const Bar = styled.span<{ $share: number; $quiet?: boolean }>`
  flex: none;
  width: calc((100% - ${FIGURE_ROOM}) * ${p => p.$share});
  min-width: 2px;
  height: 1rem;
  border-radius: 0 4px 4px 0;
  background: ${p =>
    p.$quiet ? "var(--maple-text-muted)" : "var(--maple-brand-primary)"};
`

const Figure = styled.span`
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--maple-text-strong);
`

/** A bill sent to study has ended, not moved on, so it is set under the
 * steps. */
const Aside = styled(Rows)`
  margin-top: 0.75rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--maple-surface-border);
`

/**
 * How far the bills heard got, as a bar a step: of the session's bills, or
 * one issue's, how many reached at least each step of the process, and how
 * many were sent to study (progress.ts).
 */
export function HowFar({
  progress,
  scope
}: {
  progress: Progress
  scope: "session" | "issue"
}) {
  const { t, i18n } = useTranslation("issues")
  const number = new Intl.NumberFormat(i18n.language)
  const percent = new Intl.NumberFormat(i18n.language, {
    style: "percent",
    maximumFractionDigits: 1
  })
  const share = (count: number) =>
    progress.heard > 0 ? count / progress.heard : 0
  const row = (step: keyof Progress, quiet = false) => {
    const count = progress[step]
    const of = t("progress.share", { share: percent.format(share(count)) })
    return (
      <Row key={step} title={step === "heard" ? undefined : of}>
        <span>{t(stageWords(PROGRESS_STEPS[step]))}</span>
        <Track>
          <Bar $share={share(count)} $quiet={quiet} aria-hidden />
          <Figure>{number.format(count)}</Figure>
          {step !== "heard" && <span className="visually-hidden">{of}</span>}
        </Track>
      </Row>
    )
  }
  return (
    <Section aria-labelledby="progress-title" id="progress">
      <SectionTitle id="progress-title">
        {t(`progress.title.${scope}`)}
      </SectionTitle>
      <Rows aria-label={t("progress.steps_label")}>
        {STEPS.map(step => row(step))}
      </Rows>
      <Aside as="ul" aria-label={t("progress.study_label")}>
        {row("study", true)}
      </Aside>
      <Method>
        {t("progress.lead")} {t("progress.note")}
      </Method>
    </Section>
  )
}
