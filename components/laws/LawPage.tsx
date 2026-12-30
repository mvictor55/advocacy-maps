import { useTranslation } from "next-i18next"
import styled from "styled-components"
import {
  DottedInternal,
  Eyebrow,
  PageColumn,
  Title
} from "../conference/styles"
import { formatBillId } from "../formatting"
import { issueOf } from "../getStarted/issues"
import { issueHref, partHref } from "../issues/address"
import { Line, Section, SectionTitle } from "../issues/IssueDetails"
import { LineagePicture } from "../issues/LineagePicture"
import { Why } from "../issues/parts"
import { sessionYears } from "../issues/session"
import { shortTitle } from "../issues/shortTitle"
import { Nav, Steps as Levels, Trail } from "../issues/Trail"
import { inSentence, usePartName } from "../issues/usePartName"
import { maple } from "../links"
import { formatDate } from "../wrapped/format"
import { lawKey, lawUrl } from "../wrapped/stats"
import { daysAfter, daysBetween, monthsBetween } from "./lawPath"
import { LawPath } from "./LawPath"
import type { LawPageProps } from "./loadLaw"
import { MANY } from "./places"
import type { CitedLine } from "./summaries"

const Top = styled.header`
  padding: 0.75rem 0 1.5rem;
`

const Official = styled.p`
  max-width: 48rem;
  margin: 0.75rem 0 0;
  font-size: 1rem;
  line-height: 1.5;
  color: var(--maple-text-body);
`

const Facts = styled.ul`
  list-style: none;
  margin: 1rem 0 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1.25rem;
  font-size: 0.9375rem;
  color: var(--maple-text-strong);
`

const Stamp = styled.li`
  padding: 0.25rem 0.75rem;
  font-weight: 700;
  color: var(--maple-color-green-subtle-text);
  background: var(--maple-color-green-subtle-bg);
  border: 1px solid var(--maple-color-green-subtle-border);
  border-radius: var(--maple-radius-pill);
`

/** The page's reading, and beside it on a wide window where the law fits. */
const Columns = styled.div`
  display: grid;
  gap: 0 1.5rem;

  @media (min-width: 64rem) {
    grid-template-columns: minmax(0, 2fr) minmax(16rem, 1fr);
    align-items: start;
  }
`

const Points = styled.ul`
  max-width: 46rem;
  margin: 0.75rem 0 0;
  padding-left: 1.25rem;
  font-size: 1.0625rem;
  line-height: 1.55;
  color: var(--maple-text-strong);

  li + li {
    margin-top: 0.625rem;
  }
`

const Cite = styled.span`
  font-size: 0.8125rem;
  color: var(--maple-text-muted);
  white-space: nowrap;
`

const Dates = styled.dl`
  max-width: 46rem;
  margin: 0.5rem 0 0;
  font-size: 1rem;
  line-height: 1.5;

  > div {
    padding: 0.625rem 0;
    border-top: 1px solid var(--maple-surface-border);
  }
  dt {
    font-weight: 700;
    color: var(--maple-text-strong);
  }
  dd {
    margin: 0;
    color: var(--maple-text-body);
  }

  @media (min-width: 48rem) {
    > div {
      display: grid;
      grid-template-columns: 12rem minmax(0, 1fr);
      column-gap: 1rem;
    }
  }
`

const Sub = styled.h3`
  margin: 1.5rem 0 0;
  font-size: 1rem;
  font-weight: 700;
  color: var(--maple-text-strong);
`

const Small = styled.p`
  max-width: 46rem;
  margin: 1rem 0 0;
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--maple-text-muted);
`

const Glance = styled.ul`
  list-style: none;
  margin: 0.25rem 0 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1.5rem;
  font-weight: 700;
  color: var(--maple-text-strong);
`

const Links = styled.ul`
  list-style: none;
  margin: 0.5rem 0 0;
  padding: 0;

  li {
    padding: 0.625rem 0;
    border-top: 1px solid var(--maple-surface-border);
    font-size: 0.9375rem;
    line-height: 1.4;
  }
  span {
    display: block;
    font-size: 0.8125rem;
    color: var(--maple-text-muted);
  }
`

function Sections({ line }: { line: CitedLine }) {
  const { t } = useTranslation("laws")
  if (!line.sections) return null
  const many = /[,–]/.test(line.sections)
  return (
    <>
      {" "}
      <Cite>
        (
        {t(
          many ? "does.sections" : "does.section",
          line as { sections: string }
        )}
        )
      </Cite>
    </>
  )
}

function Does({
  court,
  law,
  summary,
  billSummary
}: Pick<LawPageProps, "court" | "law" | "summary" | "billSummary">) {
  const { t } = useTranslation("laws")
  const ai = (
    <DottedInternal href="/about/how-maple-uses-ai">
      {t("does.ai_link")}
    </DottedInternal>
  )
  return (
    <Section id="does" aria-labelledby="does-title">
      <SectionTitle id="does-title">{t("does.title")}</SectionTitle>
      {summary ? (
        <>
          <Points>
            {summary.does.map(line => (
              <li key={line.text}>
                {line.text}
                <Sections line={line} />
              </li>
            ))}
          </Points>
          {(summary.starts || summary.dates.length > 0) && (
            <>
              <Sub>{t("does.dates")}</Sub>
              <Dates>
                {summary.starts && (
                  <div>
                    <dt>
                      {formatDate(
                        summary.starts === "signed"
                          ? law.approved
                          : daysAfter(law.approved, 90),
                        true
                      )}
                    </dt>
                    <dd>
                      {t(`does.starts.${summary.starts}`)}
                      {summary.dates.length > 0 && ` ${t("does.starts.but")}`}
                    </dd>
                  </div>
                )}
                {summary.dates.map(line => (
                  <div key={line.when + line.text}>
                    <dt>{line.when}</dt>
                    <dd>
                      {line.text}
                      <Sections line={line} />
                    </dd>
                  </div>
                ))}
              </Dates>
            </>
          )}
          <Small>
            {summary.checked
              ? t("does.checked", { date: formatDate(summary.checked, true) })
              : t("does.draft")}{" "}
            {ai}
          </Small>
        </>
      ) : billSummary ? (
        <>
          <Official as="p">{billSummary}</Official>
          <Small>
            {t("does.bill", { bill: formatBillId(law.bill) })} {ai}
          </Small>
        </>
      ) : (
        <Line>{t("does.none")}</Line>
      )}
      <Line className="mt-3">
        <a href={lawUrl(law)} target="_blank" rel="noreferrer">
          {t("act")}
        </a>
      </Line>
    </Section>
  )
}

function Path({
  court,
  law,
  path,
  whole,
  chart
}: Pick<LawPageProps, "court" | "law" | "path" | "whole" | "chart">) {
  const { t } = useTranslation("laws")
  const months = monthsBetween(law.filed, law.approved)
  const count = law.numbers.length
  return (
    <Section id="path" aria-labelledby="path-title">
      <SectionTitle id="path-title">{t("path.title")}</SectionTitle>
      <Glance>
        <li>{t("path.numbers", { count })}</li>
        <li>
          {months > 1
            ? t("path.took_months", { count: months })
            : t("path.took_days", {
                count: daysBetween(law.filed, law.approved)
              })}
        </li>
        {law.conference && <li>{t("path.conference")}</li>}
      </Glance>
      {count > 1 && <Line>{t("path.why")}</Line>}
      {path === null ? (
        <Line className="mt-3">{t("path.unread")}</Line>
      ) : (
        <>
          <LawPath court={court} law={law} path={path} />
          {!whole && <Small>{t("path.partial")}</Small>}
          {chart && (
            <Why>
              <summary>{t("path.picture")}</summary>
              <LineagePicture
                chart={chart}
                court={court}
                carriedBy={law.bill}
                hearingDay={null}
              />
            </Why>
          )}
          <Small>{t("path.how")}</Small>
        </>
      )}
    </Section>
  )
}

/**
 * A law's page: what the act does, and how it became law. It is the end of
 * the story the issue pages tell (components/issues): under the same issue and
 * part, with a way back to the proposal it came from.
 */
export function LawPage({
  court,
  law,
  place,
  summary,
  billSummary,
  path,
  whole,
  chart,
  proposal,
  others
}: LawPageProps) {
  const { t } = useTranslation("laws")
  const { t: tIssues } = useTranslation("issues")
  const partName = usePartName()
  const at = place && place !== MANY ? place : null
  const issueName = at && tIssues(`catalog.issues.${at.issue}`)
  const voted = law.type === "ballot"
  const chapter = t("chapter", { chapter: law.chapter, year: law.year })
  return (
    <PageColumn>
      {at ? (
        <Trail
          court={court}
          topic={issueOf(at.issue).topic}
          issue={{ id: at.issue, name: issueName! }}
          part={{ id: at.part, name: partName(at.issue, at.part, at.name) }}
        />
      ) : (
        <Nav aria-label={t("trail.laws")}>
          <Levels>
            <li>
              <DottedInternal href={maple.laws({ court })}>
                {t("trail.laws")}
              </DottedInternal>
            </li>
          </Levels>
        </Nav>
      )}
      <Top>
        <Eyebrow>{t("eyebrow", { session: sessionYears(court) })}</Eyebrow>
        <Title>{law.person ? law.title : shortTitle(law.title)}</Title>
        {!law.person && (
          <Official>{t("act_title", { title: law.title })}</Official>
        )}
        <Facts aria-label={t("facts")}>
          <Stamp>
            {t(voted ? "voted" : "signed", {
              date: formatDate(law.approved, true)
            })}
          </Stamp>
          <li>{chapter}</li>
          {law.places.length > 0 && <li>{law.places.join(", ")}</li>}
        </Facts>
        {law.person && <Small>{t("person")}</Small>}
      </Top>
      <Columns>
        <div>
          <Does
            court={court}
            law={law}
            summary={summary}
            billSummary={billSummary}
          />
          <Path
            court={court}
            law={law}
            path={path}
            whole={whole}
            chart={chart}
          />
        </div>
        <Section as="aside" id="place" aria-labelledby="place-title">
          <SectionTitle id="place-title">{t("place.title")}</SectionTitle>
          {at ? (
            <Line>
              {t("place.lead")}{" "}
              <DottedInternal href={issueHref(court, at.issue)}>
                {issueName}
              </DottedInternal>
              {" › "}
              <DottedInternal href={partHref(court, at.issue, at.part)}>
                {partName(at.issue, at.part, at.name)}
              </DottedInternal>
            </Line>
          ) : (
            place === MANY && <Line>{t("place.many")}</Line>
          )}
          <Links>
            <li>
              <DottedInternal href={proposal.href}>
                {t(`place.${proposal.to}`, { bill: formatBillId(law.bill) })}
              </DottedInternal>
              {proposal.to === "proposal" && (
                <span>{t("place.proposal_lead")}</span>
              )}
            </li>
            {at && (
              <li>
                <DottedInternal href={maple.laws({ court, issue: at.issue })}>
                  {t("place.others_all", { issue: inSentence(issueName!) })}
                </DottedInternal>
              </li>
            )}
          </Links>
          {others.length > 0 && (
            <>
              <Sub>{t("place.others")}</Sub>
              <Links>
                {others.map(other => (
                  <li key={lawKey(other)}>
                    <DottedInternal href={maple.law({ court, ...other })}>
                      {shortTitle(other.title)}
                    </DottedInternal>
                    <span>{formatDate(other.approved)}</span>
                  </li>
                ))}
              </Links>
            </>
          )}
        </Section>
      </Columns>
    </PageColumn>
  )
}
