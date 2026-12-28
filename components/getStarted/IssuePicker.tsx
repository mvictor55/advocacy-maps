import { useTranslation } from "next-i18next"
import { useState } from "react"
import { useAsync } from "react-async-hook"
import styled from "styled-components"
import { Button } from "components/bootstrap"
import type { TopicKey } from "components/homepage/TopicChips"
import { TOPIC_KEYS } from "components/homepage/topicSubtopics"
import { namesOfHearing } from "components/issues/hearingNames"
import { currentGeneralCourt, goesBySubIssues } from "functions/src/shared"
import { Choice, ChoiceList } from "./BillChoice"
import { bySize, listIssueHearings, TourHearing } from "./hearings"
import { IssueKey, issueOf, issuesOn } from "./issues"
import { listIssueBills, loadParts, TourPart } from "./parts"
import StepLoading from "./StepLoading"

/** How many of a committee's hearings to list at first: its main ones. The
 * rest, mostly a few late bills each, are a tap away. */
const SHOWN = 6

const Groups = styled.div`
  display: grid;
  row-gap: 1.25rem;

  h3 {
    margin: 0 0 0.5rem;
    font-size: 0.9375rem;
    font-weight: 700;
    color: var(--maple-text-muted);
  }
`

const IssueGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-auto-rows: 1fr;
  gap: 0.5rem;

  @media (min-width: 48rem) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
`

/** An issue to choose. Hovering only tints it, and only where there is a
 * pointer to hover with, as for the tour's other choices. */
const IssueButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 3rem;
  padding: 0.5rem 0.625rem;
  border: 2px solid var(--maple-brand-primary);
  border-radius: var(--maple-radius-lg);
  background: var(--maple-surface-base);
  color: var(--maple-brand-primary);
  font-weight: 700;
  line-height: 1.25;
  text-align: center;

  @media (hover: hover) {
    &:hover {
      background: var(--maple-color-blue-subtle-bg);
    }
  }
  &:focus-visible {
    outline: 2px solid var(--maple-brand-primary);
    outline-offset: 2px;
  }
`

const Parts = styled.div`
  h3 {
    margin: 0 0 0.5rem;
    font-size: 1.125rem;
    font-weight: 700;
    color: var(--maple-text-strong);
  }
  h4 {
    margin: 1.5rem 0 0.5rem;
    font-size: 1rem;
    font-weight: 700;
    color: var(--maple-text-strong);
  }
  .links {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1.25rem;
    margin: 1.25rem 0 0;
  }
`

/** One hearing, as a button that chooses its bills. */
export function HearingChoice({
  hearing,
  withCommittee = false,
  onChoose
}: {
  hearing: TourHearing
  /** Names the committee, for a hearing that is not the issue's own. */
  withCommittee?: boolean
  onChoose: (id: number) => void
}) {
  const { t } = useTranslation("getStarted")
  const { t: tCommon } = useTranslation("common")
  const facts = {
    count: hearing.billIds.length,
    date: tCommon("date", { date: new Date(hearing.startsAt) })
  }
  const { name, title } = namesOfHearing(hearing)
  return (
    <Choice type="button" onClick={() => onChoose(hearing.id)}>
      {/* "Bill No" and the like are an agenda's column heading left where
          its topic should be, as on the issue's own page (isBlank). */}
      <span className="name">{name ?? t("issue.unnamed")}</span>
      {title && <span className="facts">{title}</span>}
      {withCommittee && hearing.committee && (
        <span className="facts">{hearing.committee}</span>
      )}
      <span className="facts">
        {/* A hearing still to come is when the committee asks to hear from
            the public; one already held has its record. */}
        {hearing.startsAt > Date.now()
          ? t("issue.upcoming", facts)
          : t("issue.heard", facts)}
        {hearing.hasVideo && ` ${t("issue.video")}`}
      </span>
      <span className="choose">
        {t("issue.choose", { count: hearing.billIds.length })}
      </span>
    </Choice>
  )
}

/** One part of an issue that goes by sub-issues, as a button that chooses its
 * bills. */
export function PartChoice({
  part,
  onChoose
}: {
  part: TourPart
  onChoose: (id: number) => void
}) {
  const { t } = useTranslation("getStarted")
  const count = part.billIds.length
  return (
    <Choice type="button" onClick={() => onChoose(part.id)}>
      <span className="name">{part.name}</span>
      {part.covers && <span className="facts">{part.covers}</span>}
      <span className="choose">{t("issue.chooseCount", { count })}</span>
    </Choice>
  )
}

/**
 * The first choice in the guided sign-up: an issue, then a part of it.
 *
 * The issues are the subjects the Legislature's committees work on, listed
 * under the homepage's topics (./issues.ts). An issue's parts are its
 * committee's hearings this session, each a group of bills heard together
 * under the committee's own name for it, read from the hearings search. A
 * hearing chosen here is where the tour looks next. An issue whose bills have
 * been sorted by subject has those subjects for its parts instead, whenever
 * their bills were heard (./parts.ts).
 */
export default function IssuePicker({
  topic,
  issue,
  onIssue,
  onHearing,
  onSearch
}: {
  /** A topic named by the session's link, whose issues are listed alone at
   * first. */
  topic: TopicKey | null
  issue: IssueKey | null
  onIssue: (issue: IssueKey | null) => void
  /** Called with the number of a hearing or, in an issue that goes by
   * sub-issues, of one of those; or "all" for every bill the issue's
   * committees heard. */
  onHearing: (hearing: number | "all") => void
  /** Leaves for the bill search. */
  onSearch: () => void
}) {
  const { t, i18n } = useTranslation("getStarted")
  const { t: tHome } = useTranslation("homepage")
  const [everyTopic, setEveryTopic] = useState(false)
  const [everyHearing, setEveryHearing] = useState(false)
  const hearings = useAsync(async () => {
    if (!issue) return null
    const held = await listIssueHearings(issueOf(issue), currentGeneralCourt)
    const [all, parts] = await Promise.all([
      listIssueBills(issue, currentGeneralCourt, held),
      goesBySubIssues(currentGeneralCourt, issue)
        ? loadParts(issue, currentGeneralCourt)
        : null
    ])
    return { ...held, all, parts }
  }, [issue])

  if (!issue) {
    const topics = topic && !everyTopic ? [topic] : TOPIC_KEYS
    return (
      <>
        <Groups>
          {topics.map(key => (
            <section key={key}>
              <h3>{tHome(`topics.${key}`)}</h3>
              <IssueGrid>
                {issuesOn(key).map(({ key: issueKey }) => (
                  <IssueButton
                    key={issueKey}
                    type="button"
                    onClick={() => onIssue(issueKey as IssueKey)}
                  >
                    {t(`issues.${issueKey}`)}
                  </IssueButton>
                ))}
              </IssueGrid>
            </section>
          ))}
        </Groups>
        {topic && !everyTopic && (
          <p className="note">
            <Button
              variant="link"
              className="p-0"
              onClick={() => setEveryTopic(true)}
            >
              {t("issue.everyTopic")}
            </Button>
          </p>
        )}
      </>
    )
  }

  const name = t(`issues.${issue}`)
  const own = bySize(hearings.result?.own ?? [])
  const also = bySize(hearings.result?.also ?? [])
  // Every bill of the issue's, whichever committee's hearing took it up.
  const all = hearings.result?.all ?? { billIds: [], hearings: [] }
  // The committees as the hearings name them, so a renamed one reads as it
  // does on its hearings.
  const committees = Array.from(
    new Set(own.flatMap(({ committee }) => (committee ? [committee] : [])))
  )
  // Its parts where it goes by sub-issues; with those, its hearings are not
  // offered.
  const parts = hearings.result?.parts?.filter(p => p.billIds.length > 0)
  const shown = parts ? [] : everyHearing ? own : own.slice(0, SHOWN)

  return (
    <Parts>
      <h3>{name}</h3>
      {hearings.loading ? (
        <StepLoading label={t("issue.loading")} />
      ) : hearings.error ? (
        <p role="alert">{t("issue.failed")}</p>
      ) : own.length + also.length === 0 ? (
        <p>{t("issue.none")}</p>
      ) : (
        <>
          {committees.length > 0 && (
            <p>
              {t(parts ? "issue.leadParts" : "issue.lead", {
                count: committees.length,
                committees: new Intl.ListFormat(i18n.language, {
                  type: "conjunction"
                }).format(committees)
              })}
            </p>
          )}
          <ChoiceList>
            {own.length > 1 && (
              <li>
                <Choice type="button" onClick={() => onHearing("all")}>
                  <span className="name">
                    {t("issue.all", { issue: name })}
                  </span>
                  <span className="facts">
                    {t("issue.allFacts", {
                      count: all.billIds.length,
                      hearings: all.hearings.length
                    })}
                  </span>
                  <span className="choose">
                    {t("issue.choose", { count: all.billIds.length })}
                  </span>
                </Choice>
              </li>
            )}
            {parts?.map(part => (
              <li key={part.id}>
                <PartChoice part={part} onChoose={onHearing} />
              </li>
            ))}
            {shown.map(hearing => (
              <li key={hearing.id}>
                <HearingChoice hearing={hearing} onChoose={onHearing} />
              </li>
            ))}
          </ChoiceList>
          {!parts && own.length > shown.length && (
            <p className="note">
              <Button
                variant="link"
                className="p-0"
                onClick={() => setEveryHearing(true)}
              >
                {t("issue.more", { count: own.length - shown.length })}
              </Button>
            </p>
          )}
          {!parts && also.length > 0 && (
            <>
              <h4>{t("issue.also")}</h4>
              <ChoiceList>
                {also.map(hearing => (
                  <li key={hearing.id}>
                    <HearingChoice
                      hearing={hearing}
                      withCommittee
                      onChoose={onHearing}
                    />
                  </li>
                ))}
              </ChoiceList>
            </>
          )}
        </>
      )}
      <p className="links">
        <Button variant="link" className="p-0" onClick={() => onIssue(null)}>
          {t("issue.change")}
        </Button>
        <Button variant="link" className="p-0" onClick={onSearch}>
          {t("issue.search")}
        </Button>
      </p>
    </Parts>
  )
}
