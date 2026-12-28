import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { DottedInternal } from "../conference/styles"
import { clockTime, hearingHref } from "../getStarted/hearings"
import { Part } from "./HearingThreads"
import { Line, Section, SectionTitle } from "./IssueDetails"
import type { Cited, Moment, SynthesisRecord } from "./synthesis"

/** What the record is and is not, before anything it says. */
const Status = styled.p`
  margin: 0.75rem 0 0;
  padding: 0.75rem 1rem;
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--maple-text-body);
  background: var(--maple-color-blue-subtle-bg);
  border: 1px solid var(--maple-color-blue-subtle-border);
  border-radius: var(--maple-radius-md);
`

const Overview = styled.ul`
  margin: 1rem 0 0;
  padding-left: 1.25rem;
  font-size: 1.0625rem;
  line-height: 1.5;
  color: var(--maple-text-strong);

  li + li {
    margin-top: 0.375rem;
  }
`

const Points = styled.ul`
  list-style: none;
  margin: 0.5rem 0 0;
  padding: 0;

  > li {
    padding: 0.625rem 0;
    border-top: 1px solid var(--maple-surface-border);
    font-size: 0.9375rem;
    line-height: 1.5;
    color: var(--maple-text-body);
  }
  > li > strong {
    color: var(--maple-text-strong);
  }
`

/** The moments a sentence rests on, each opening the hearing there. */
const Moments = styled.span`
  display: block;
  font-size: 0.8125rem;
  color: var(--maple-text-muted);

  a {
    display: inline-block;
    padding: 0.25rem 0;
    margin-right: 0.625rem;
  }
`

const Fold = styled.details`
  margin-top: 1rem;

  > summary {
    display: flex;
    align-items: center;
    min-height: 2.75rem;
    font-weight: 700;
    color: var(--maple-brand-primary);
    cursor: pointer;
  }
`

function Cites({ at, eventId }: { at: Moment[]; eventId: number }) {
  const { t } = useTranslation("issues")
  return (
    <Moments>
      {t("synthesis.heard_at")}{" "}
      {at.map(seconds => (
        <DottedInternal
          key={seconds}
          href={hearingHref(eventId, {
            video: 0,
            start: seconds * 1000,
            excerpt: ""
          })}
        >
          {clockTime(seconds * 1000)}
        </DottedInternal>
      ))}
    </Moments>
  )
}

function Point({ point, eventId }: { point: Cited; eventId: number }) {
  return (
    <li>
      {point.text}
      <Cites at={point.at} eventId={eventId} />
    </li>
  )
}

/**
 * The synthesis of the testimony on a thread (synthesis/types.ts), on the
 * thread's page. What it is comes first: who wrote it, from what, what was
 * not read, and that no person has checked it. Then the three-line
 * overview, and the layers behind it folded under, every sentence with the
 * moments of the hearing it rests on.
 */
export function ThreadSynthesis({
  record,
  eventId
}: {
  record: SynthesisRecord
  eventId: number
}) {
  const { t } = useTranslation("issues")
  const { coverage } = record
  return (
    <Section id="said" aria-labelledby="said-title">
      <SectionTitle id="said-title">{t("thread.nav.said")}</SectionTitle>
      <Status>
        <strong>
          {t(record.signedOff ? "synthesis.checked" : "synthesis.unchecked")}
        </strong>{" "}
        {t("synthesis.made", {
          model: record.model,
          date: record.generatedAt
        })}{" "}
        {coverage.read} {coverage.notRead}
      </Status>
      <Overview>
        {record.overview.map(line => (
          <li key={line}>{line}</li>
        ))}
      </Overview>
      <Line>
        {t("synthesis.sides", {
          count: coverage.speakers,
          support: coverage.support,
          oppose: coverage.oppose,
          neutral: coverage.neutral,
          unclear: coverage.unclear,
          stated: coverage.stated,
          inferred: coverage.inferred
        })}{" "}
        {t("synthesis.not_opinion")}
      </Line>
      <Fold>
        <summary>{t("synthesis.more")}</summary>
        <Part as="h3">{t("synthesis.who")}</Part>
        <Points>
          <li>
            {record.speakers.map(s => `${s.kind}: ${s.count}`).join(" · ")}
          </li>
          <Point point={record.places} eventId={eventId} />
          <Point point={record.organized} eventId={eventId} />
        </Points>
        <Part as="h3">{t("synthesis.arguments")}</Part>
        <Line>{t("synthesis.arguments_lead")}</Line>
        <Points>
          {record.arguments.map(argument => (
            <li key={argument.text}>
              <strong>
                {t("synthesis.breadth", {
                  count: argument.speakers,
                  total: coverage.speakers
                })}
              </strong>{" "}
              {argument.text}
              <Cites at={argument.at} eventId={eventId} />
            </li>
          ))}
        </Points>
        <Part as="h3">{t("synthesis.also")}</Part>
        <Points>
          {record.alsoRaised.map(point => (
            <Point key={point.text} point={point} eventId={eventId} />
          ))}
        </Points>
        <Part as="h3">{t("synthesis.common")}</Part>
        <Points>
          {record.commonGround.map(point => (
            <Point key={point.text} point={point} eventId={eventId} />
          ))}
        </Points>
        <Part as="h3">{t("synthesis.cruxes")}</Part>
        <Line>{t("synthesis.cruxes_lead")}</Line>
        <Points>
          {record.cruxes.map(crux => (
            <li key={crux.question}>
              <strong>{crux.question}</strong>
              <Points>
                {crux.views.map(view => (
                  <Point key={view.text} point={view} eventId={eventId} />
                ))}
                <li>
                  <strong>{t("synthesis.would_settle")}</strong>{" "}
                  {crux.wouldSettle}
                </li>
              </Points>
            </li>
          ))}
        </Points>
        <Part as="h3">{t("synthesis.claims")}</Part>
        <Line>{t("synthesis.claims_lead")}</Line>
        <Points>
          {record.claims.map(claim => (
            <li key={claim.text}>
              <strong>{t(`synthesis.status.${claim.status}`)}</strong>{" "}
              {claim.text} {claim.note}
              <Cites at={claim.at} eventId={eventId} />
            </li>
          ))}
        </Points>
        <Line>{t("synthesis.next")}</Line>
      </Fold>
    </Section>
  )
}
