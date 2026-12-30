import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { DottedInternal } from "../conference/styles"
import { Callout, Line, Section, SectionTitle } from "../issues/IssueDetails"
import { shortTitle } from "../issues/shortTitle"
import { maple } from "../links"
import { formatDate } from "../wrapped/format"
import { lawKey } from "../wrapped/stats"
import type { IssueLaws, LawRef } from "./places"

const Laws = styled.ul`
  list-style: none;
  margin: 0.5rem 0 0;
  padding: 0;

  li {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0 1rem;
    padding: 0.625rem 0;
    border-top: 1px solid var(--maple-surface-border);
    font-size: 0.9375rem;
    line-height: 1.4;
  }
  span {
    font-size: 0.875rem;
    color: var(--maple-text-muted);
  }
`

/** On the page of a proposal or a bill that became law: the act, and the way
 * to its page. Nothing where it did not, or where the law pages are off. */
export function LawCallout({
  court,
  laws,
  of
}: {
  court: number
  /** With `became` false, a law the record ties the bill to and which it is
   * not itself. */
  laws?: (LawRef & { became?: boolean })[] | null
  of: "proposal" | "bill"
}) {
  const { t } = useTranslation("laws")
  return (
    <>
      {(laws ?? []).map(law => (
        <Callout key={lawKey(law)}>
          {t(
            of === "proposal"
              ? "callout.one"
              : law.became
              ? "callout.bill"
              : "callout.tied"
          )}{" "}
          <strong>
            {t("chapter", { chapter: law.chapter, year: law.year })}
          </strong>
          {`, ${formatDate(law.approved, true)}. `}
          <DottedInternal href={maple.law({ court, ...law })}>
            {t("callout.how")}
          </DottedInternal>
        </Callout>
      ))}
    </>
  )
}

/** On an issue's page: the laws its bills became this session. */
export function LawsOfIssue({
  court,
  issueKey,
  laws
}: {
  court: number
  issueKey: string
  laws?: IssueLaws | null
}) {
  const { t } = useTranslation("laws")
  if (!laws) return null
  const { statewide, others } = laws
  return (
    <Section id="laws" aria-labelledby="laws-title">
      <SectionTitle id="laws-title">{t("issue.title")}</SectionTitle>
      {statewide.length > 0 && (
        <Laws>
          {statewide.map(law => (
            <li key={lawKey(law)}>
              <DottedInternal href={maple.law({ court, ...law })}>
                {shortTitle(law.title)}
              </DottedInternal>
              <span>{formatDate(law.approved)}</span>
            </li>
          ))}
        </Laws>
      )}
      {others > 0 && (
        <Line>
          {t(statewide.length > 0 ? "issue.others" : "issue.only", {
            count: others
          })}{" "}
          <DottedInternal href={maple.laws({ court, issue: issueKey })}>
            {t("issue.all")}
          </DottedInternal>
        </Line>
      )}
    </Section>
  )
}
