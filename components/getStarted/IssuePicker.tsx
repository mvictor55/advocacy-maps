import { useTranslation } from "next-i18next"
import { useState } from "react"
import { useAsync } from "react-async-hook"
import styled from "styled-components"
import { Button } from "components/bootstrap"
import type { TopicKey } from "components/homepage/TopicChips"
import { TOPIC_KEYS } from "components/homepage/topicSubtopics"
import { currentGeneralCourt } from "functions/src/shared"
import { Choice, ChoiceList } from "./BillChoice"
import { listIssueHearings } from "./hearings"
import { IssueKey, issueOf, issuesOn } from "./issues"
import { listIssueBills, loadParts, TourPart } from "./parts"
import StepLoading from "./StepLoading"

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

/** One sub-issue, as a button that chooses its bills. */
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
 * The first choice in the guided sign-up: an issue, then a sub-issue of it.
 *
 * The issues are the subjects the Legislature's committees work on, listed
 * under the homepage's topics (./issues.ts). An issue's sub-issues are the
 * subjects its bills are sorted into, whenever they were heard (./parts.ts),
 * and the one chosen here is where the tour looks next.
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
  /** Called with the number of a sub-issue, or "all" for every bill on the
   * issue that a committee has heard. */
  onHearing: (hearing: number | "all") => void
  /** Leaves for the bill search. */
  onSearch: () => void
}) {
  const { t, i18n } = useTranslation("getStarted")
  const { t: tHome } = useTranslation("homepage")
  const [everyTopic, setEveryTopic] = useState(false)
  const hearings = useAsync(async () => {
    if (!issue) return null
    const held = await listIssueHearings(issueOf(issue), currentGeneralCourt)
    const [all, parts] = await Promise.all([
      listIssueBills(issue, currentGeneralCourt, held),
      loadParts(issue, currentGeneralCourt)
    ])
    return { own: held.own, all, parts }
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
  const own = hearings.result?.own ?? []
  // Every bill of the issue's, whichever committee's hearing took it up.
  const all = hearings.result?.all ?? { billIds: [], hearings: [] }
  // The committees as the hearings name them, so a renamed one reads as it
  // does on its hearings.
  const committees = Array.from(
    new Set(own.flatMap(({ committee }) => (committee ? [committee] : [])))
  )
  const parts = hearings.result?.parts.filter(p => p.billIds.length > 0) ?? []

  return (
    <Parts>
      <h3>{name}</h3>
      {hearings.loading ? (
        <StepLoading label={t("issue.loading")} />
      ) : hearings.error ? (
        <p role="alert">{t("issue.failed")}</p>
      ) : all.billIds.length === 0 ? (
        <p>{t("issue.none")}</p>
      ) : (
        <>
          {committees.length > 0 && (
            <p>
              {t("issue.leadSubIssues", {
                count: committees.length,
                committees: new Intl.ListFormat(i18n.language, {
                  type: "conjunction"
                }).format(committees)
              })}
            </p>
          )}
          <ChoiceList>
            {all.hearings.length > 1 && (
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
            {parts.map(part => (
              <li key={part.id}>
                <PartChoice part={part} onChoose={onHearing} />
              </li>
            ))}
          </ChoiceList>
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
