import { useTranslation } from "next-i18next"
import { useAsync } from "react-async-hook"
import styled from "styled-components"
import { useAuth } from "components/auth"
import { Spinner } from "components/bootstrap"
import { partHref } from "components/issues/address"
import { Internal } from "components/links"
import { BaseFollowButton } from "components/shared/FollowButton"
import {
  followSubIssue,
  unfollowSubIssue
} from "components/shared/FollowingQueries"
import { subIssueTopicName } from "functions/src/shared"
import type { IssueKey } from "./issues"
import { loadParts, TourPart } from "./parts"

const Rows = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  row-gap: 0.5rem;
`

const Row = styled.li`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--maple-surface-border);
  border-radius: var(--maple-radius-lg);
  background: var(--maple-surface-base);

  .who {
    display: grid;
    min-width: 0;
  }
  .name {
    font-weight: 700;
    color: var(--maple-text-strong);
    overflow-wrap: anywhere;
  }
  .facts {
    font-size: 0.9375rem;
    color: var(--maple-text-muted);
  }
  .follow-button {
    flex: none;
  }
`

const Section = styled.section`
  display: grid;
  row-gap: 0.5rem;
  margin-bottom: 1rem;
`

/** The sub-issues of an issue the tour offers to follow, the one picked first.
 * Not offered are the few that are no subject, whose bills can only be
 * followed one by one (`apart` in functions/src/shared/subIssues.ts). */
async function loadOffers(
  issue: IssueKey,
  court: number,
  chosen: number | null
): Promise<TourPart[]> {
  const parts = (await loadParts(issue, court)).filter(part => !part.apart)
  return [
    ...parts.filter(({ id }) => id === chosen),
    ...parts.filter(({ id }) => id !== chosen)
  ]
}

/**
 * The sub-issues of the chosen issue, each to follow as one: every bill under
 * it, now and as they move. The sub-issue a person picked earlier in the tour
 * comes first. Following is the site's own, the same record a sub-issue's page
 * makes, so it shows on the Following tab and can be undone there.
 */
export default function FollowSubIssues({
  issue,
  court,
  chosen
}: {
  issue: IssueKey
  court: number
  /** The sub-issue picked earlier in the tour, if one was. */
  chosen: number | null
}) {
  const { t } = useTranslation("getStarted")
  const uid = useAuth().user?.uid
  const offers = useAsync(loadOffers, [issue, court, chosen])
  const issueName = t(`issues.${issue}`)

  // One with no bills yet can be followed all the same: the server adds them
  // as they come.
  const refOf = ({ id, name, numbers }: TourPart) => ({
    court,
    issueId: issue,
    subIssueId: id,
    name,
    billIds: numbers
  })
  return (
    <Section>
      <h3 className="subheading">
        {t("follow.subIssues", { issue: issueName })}
      </h3>
      {offers.error ? (
        <p className="note">{t("follow.subIssuesFailed")}</p>
      ) : !offers.result ? (
        <Spinner animation="border" size="sm" role="status">
          <span className="visually-hidden">{t("follow.loading")}</span>
        </Spinner>
      ) : (
        <>
          <Rows>
            {offers.result.map(part => (
              <Row key={part.id}>
                <span className="who">
                  {/* A new tab, so the draft on this page is kept. */}
                  <Internal
                    href={partHref(court, issue, part.id)}
                    className="name"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {part.name}
                  </Internal>
                  <span className="facts">
                    {part.billIds.length > 0
                      ? t("follow.subIssueBills", {
                          count: part.billIds.length
                        })
                      : t("follow.subIssueFacts")}
                  </span>
                </span>
                <BaseFollowButton
                  topicName={subIssueTopicName(court, part.id)}
                  followAction={() => followSubIssue(uid, refOf(part))}
                  unfollowAction={() => unfollowSubIssue(uid, refOf(part))}
                  displayName={part.name}
                />
              </Row>
            ))}
          </Rows>
          <p className="note">
            {t("follow.subIssuesNote")}{" "}
            <Internal
              href={`/issues/${court}/${issue}`}
              target="_blank"
              rel="noreferrer"
            >
              {t("follow.subIssuesAll", { issue: issueName })}
            </Internal>
          </p>
        </>
      )}
    </Section>
  )
}
