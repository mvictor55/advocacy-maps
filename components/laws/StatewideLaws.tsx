import { useTranslation } from "next-i18next"
import styled from "styled-components"
import { ISSUES } from "../../functions/src/shared"
import { DottedInternal } from "../conference/styles"
import { formatBillId } from "../formatting"
import type { IssueKey } from "../getStarted/issues"
import { issueHref } from "../issues/address"
import { shortTitle } from "../issues/shortTitle"
import { maple } from "../links"
import { formatDate } from "../wrapped/format"
import { lawKey } from "../wrapped/stats"
import type { SessionLaw } from "../wrapped/types"
import { daysBetween, monthsBetween } from "./lawPath"
import { isStatewide, LawPlace, MANY } from "./places"

/** The first line of a law's summary, and how many follow it. */
export type LawBrief = { text: string; more: number }

const Groups = styled.div`
  display: grid;
  gap: 1rem;
  margin-top: 1.25rem;
`

/** An issue and its laws: the name beside them on a wide window. */
const Group = styled.section`
  padding: 1.25rem;
  background: var(--maple-surface-base);
  border: 1px solid var(--maple-card-edge);
  border-radius: 0.75rem;

  h3 {
    margin: 0 0 0.25rem;
    font-size: 1.0625rem;
    line-height: 1.35;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li + li {
    margin-top: 1rem;
    padding-top: 1rem;
    border-top: 1px solid var(--maple-surface-border);
  }

  @media (min-width: 48rem) {
    display: grid;
    grid-template-columns: 11rem minmax(0, 1fr);
    column-gap: 1.5rem;
  }
`

const Name = styled.div`
  font-size: 1.0625rem;
  font-weight: 700;
  line-height: 1.35;
`

const What = styled.p`
  max-width: 44rem;
  margin: 0.25rem 0 0;
  line-height: 1.5;
  color: var(--maple-text-body);
`

const Facts = styled.p`
  margin: 0.375rem 0 0;
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--maple-text-muted);
`

const Figures = styled.ul`
  list-style: none;
  margin: 1rem 0 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 2rem;

  strong {
    margin-right: 0.375rem;
    font-size: 1.5rem;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
    color: var(--maple-brand-primary);
  }
`

const median = (numbers: number[]) => {
  const sorted = [...numbers].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2
}

/** How the Legislature's statewide laws moved, in three figures. A law the
 * voters made took another way, and is left out. */
export function roadFigures(laws: SessionLaw[]) {
  const passed = laws.filter(law => law.type === "statewide")
  return {
    total: passed.length,
    renumbered: passed.filter(law => law.numbers.length > 1).length,
    conference: passed.filter(law => law.conference).length,
    months: passed.length
      ? Math.round(
          median(passed.map(law => monthsBetween(law.filed, law.approved)))
        )
      : 0
  }
}

/** The statewide laws under their issues, in the order the issues go. */
export function byIssue(
  laws: SessionLaw[],
  places: Record<string, LawPlace | typeof MANY | null>
): { issue: IssueKey; laws: SessionLaw[] }[] {
  const placed = laws.filter(isStatewide).map(law => {
    const place = places[lawKey(law)]
    return { law, issue: place && place !== MANY ? place.issue : null }
  })
  return ISSUES.map(({ key }) => ({
    issue: key as IssueKey,
    laws: placed
      .filter(p => p.issue === key)
      .map(p => p.law)
      .sort((a, b) => b.approved.localeCompare(a.approved))
  })).filter(group => group.laws.length > 0)
}

/**
 * The laws that apply across the state, by issue: what each does in a line,
 * and how far it came to become one. They are a small share of a session's
 * laws and most of what readers come for, so they are set out in full over
 * the list of all of them.
 */
export function StatewideLaws({
  court,
  laws,
  places,
  briefs
}: {
  court: number
  laws: SessionLaw[]
  places: Record<string, LawPlace | typeof MANY | null>
  briefs: Record<string, LawBrief>
}) {
  const { t } = useTranslation("laws")
  const { t: tIssues } = useTranslation("issues")
  const groups = byIssue(laws, places)
  const figures = roadFigures(laws)
  const road = (law: SessionLaw) => {
    const months = monthsBetween(law.filed, law.approved)
    return [
      law.type === "ballot"
        ? t("statewide.voted", { date: formatDate(law.approved) })
        : t("statewide.signed", { date: formatDate(law.approved) }),
      ...(law.type === "ballot"
        ? []
        : [
            law.numbers.length > 1
              ? t("path.numbers", { count: law.numbers.length })
              : t("statewide.one_number", { bill: formatBillId(law.bill) }),
            months > 1
              ? t("statewide.months", { count: months })
              : t("statewide.days", {
                  count: daysBetween(law.filed, law.approved)
                })
          ]),
      ...(law.conference ? [t("statewide.conference")] : [])
    ].join(" · ")
  }
  if (groups.length === 0) return null
  return (
    <section aria-labelledby="statewide">
      <h2 id="statewide">{t("statewide.title")}</h2>
      <p>{t("statewide.lead")}</p>
      <Facts>{t("statewide.note")}</Facts>
      <Figures aria-label={t("statewide.figures")}>
        <li>
          <strong>
            {t("statewide.share", {
              count: figures.renumbered,
              total: figures.total
            })}
          </strong>
          {t("statewide.renumbered")}
        </li>
        <li>
          <strong>
            {t("statewide.share", {
              count: figures.conference,
              total: figures.total
            })}
          </strong>
          {t("statewide.conferences")}
        </li>
        <li>
          <strong>{t("statewide.months", { count: figures.months })}</strong>
          {t("statewide.typical")}
        </li>
      </Figures>
      <Groups>
        {groups.map(({ issue, laws }) => (
          <Group key={issue} aria-labelledby={`laws-${issue}`}>
            <h3 id={`laws-${issue}`}>
              <DottedInternal href={issueHref(court, issue)}>
                {tIssues(`catalog.issues.${issue}`)}
              </DottedInternal>
            </h3>
            <ul>
              {laws.map(law => {
                const brief = briefs[lawKey(law)]
                return (
                  <li key={lawKey(law)}>
                    <Name>
                      <DottedInternal href={maple.law({ court, ...law })}>
                        {shortTitle(law.title)}
                      </DottedInternal>
                    </Name>
                    {brief && (
                      <What>
                        {brief.text}
                        {brief.more > 0 &&
                          ` ${t("statewide.more", { count: brief.more })}`}
                      </What>
                    )}
                    <Facts>{road(law)}</Facts>
                  </li>
                )
              })}
            </ul>
          </Group>
        ))}
      </Groups>
    </section>
  )
}
