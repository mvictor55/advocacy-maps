import { useTranslation } from "next-i18next"
import { useAsync } from "react-async-hook"
import styled from "styled-components"
import { useAuth } from "components/auth"
import { Spinner } from "components/bootstrap"
import { partHref } from "components/issues/address"
import {
  namesOfHearing,
  namesSubject,
  plainName
} from "components/issues/hearingNames"
import { Internal } from "components/links"
import { BaseFollowButton } from "components/shared/FollowButton"
import {
  followHearing,
  followSubIssue,
  hearingTopicName,
  unfollowHearing,
  unfollowSubIssue
} from "components/shared/FollowingQueries"
import { goesBySubIssues, subIssueTopicName } from "functions/src/shared"
import { bySize, listIssueHearings, TourHearing } from "./hearings"
import { IssueKey, issueOf } from "./issues"
import { loadParts } from "./parts"

/** How many of an issue's hearings the tour offers; the issue's own page has
 * them all. An issue that goes by sub-issues has all of them offered. */
export const HEARINGS_OFFERED = 5

/**
 * The hearings of an issue the tour offers to follow: the one a person
 * picked first, then those that heard the most bills. Only hearings whose
 * name says what they were about are offered, MAPLE's plain name or the
 * committee's own, since "Late Files" is nothing to choose by.
 */
export function hearingsToOffer(
  hearings: TourHearing[],
  chosen: number | null,
  limit = HEARINGS_OFFERED
): TourHearing[] {
  const named = bySize(
    hearings.filter(h => plainName(h.id) || namesSubject(h.label, h.committee))
  )
  const first = named.filter(h => h.id === chosen)
  return [...first, ...named.filter(h => h.id !== chosen)].slice(0, limit)
}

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

type Offer = {
  key: string
  name: string
  /** The committee's own title for a hearing, where it says something else. */
  title?: string | null
  /** Its bills now, in words. */
  facts: "together" | "under"
  billCount: number
  href: string
  topicName: string
  follow: (uid: string | undefined) => Promise<void>
  unfollow: (uid: string | undefined) => Promise<void>
}

/** What the tour offers: the sub-issues of an issue that goes by them, the one
 * picked first, and otherwise its hearings
 * (functions/src/shared/subIssues.ts). */
async function loadOffers(
  issue: IssueKey,
  court: number,
  chosen: number | null
): Promise<Offer[]> {
  if (goesBySubIssues(court, issue)) {
    const parts = await loadParts(issue, court)
    return [
      ...parts.filter(({ id }) => id === chosen),
      ...parts.filter(({ id }) => id !== chosen)
    ].map(({ id, name, billIds, numbers }): Offer => {
      // One with no bills yet can be followed all the same: the server adds
      // them as they come.
      const ref = {
        court,
        issueId: issue,
        subIssueId: id,
        name,
        billIds: numbers
      }
      return {
        key: `sub-issue-${id}`,
        name,
        facts: "under",
        billCount: billIds.length,
        href: partHref(court, issue, id),
        topicName: subIssueTopicName(court, id),
        follow: uid => followSubIssue(uid, ref),
        unfollow: uid => unfollowSubIssue(uid, ref)
      }
    })
  }
  const { own, also } = await listIssueHearings(issueOf(issue), court)
  return hearingsToOffer([...own, ...also], chosen).map((h): Offer => {
    const ref = {
      court,
      issueId: issue,
      hearingId: h.id,
      name: h.label,
      startsAt: h.startsAt,
      billIds: h.billIds
    }
    const { name, title } = namesOfHearing(h)
    return {
      key: `hearing-${h.id}`,
      name: name ?? h.label,
      title,
      facts: "together",
      billCount: h.billIds.length,
      href: partHref(court, issue, h.id),
      topicName: hearingTopicName(ref),
      follow: uid => followHearing(uid, ref),
      unfollow: uid => unfollowHearing(uid, ref)
    }
  })
}

/**
 * The parts of the chosen issue, each to follow as one: every bill under it,
 * now and as they move. The part a person picked earlier in the tour comes
 * first. Following is the site's own, the same record a sub-issue's page
 * makes, so it shows on the Following tab and can be undone there.
 */
export default function FollowSubIssues({
  issue,
  court,
  chosen
}: {
  issue: IssueKey
  court: number
  /** The part picked earlier in the tour, if one was. */
  chosen: number | null
}) {
  const { t } = useTranslation("getStarted")
  const uid = useAuth().user?.uid
  const offers = useAsync(loadOffers, [issue, court, chosen])
  const issueName = t(`issues.${issue}`)

  if (offers.result?.length === 0) return null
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
            {offers.result.map(offer => (
              <Row key={offer.key}>
                <span className="who">
                  {/* A new tab, so the draft on this page is kept. */}
                  <Internal
                    href={offer.href}
                    className="name"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {offer.name}
                  </Internal>
                  {offer.title && <span className="facts">{offer.title}</span>}
                  <span className="facts">
                    {offer.facts === "together"
                      ? t("follow.subIssueBills", { count: offer.billCount })
                      : offer.billCount > 0
                      ? t("follow.partBills", { count: offer.billCount })
                      : t("follow.subIssueFacts")}
                  </span>
                </span>
                <BaseFollowButton
                  topicName={offer.topicName}
                  followAction={() => offer.follow(uid)}
                  unfollowAction={() => offer.unfollow(uid)}
                  displayName={offer.name}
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
