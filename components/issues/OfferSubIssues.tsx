import { useTranslation } from "next-i18next"
import { useAsync } from "react-async-hook"
import styled from "styled-components"
import { subIssueToFollow, subIssueTopicName } from "../../functions/src/shared"
import { useAuth } from "../auth"
import type { IssueKey } from "../getStarted/issues"
import { FollowingLabel, useFollowTopic } from "../shared/FollowButton"
import { followSubIssue, unfollowSubIssue } from "../shared/FollowingQueries"
import { usePartName } from "./usePartName"

/** A sub-issue to offer: what a proposal is associated with. */
export type OfferedSubIssue = { issue: IssueKey; id: number }

const Offers = styled.ul`
  list-style: none;
  margin: 0.75rem 0 0;
  padding: 0;
  display: grid;
  row-gap: 0.5rem;
  text-align: left;
`

const Offer = styled.li`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.625rem 0.75rem;
  font-size: 0.875rem;
  line-height: 1.45;
  color: var(--maple-text-strong);
  background: var(--maple-surface-base);
  border: 1px solid var(--maple-surface-border);
  border-radius: var(--maple-radius-md);

  button {
    flex: none;
    min-height: 2.75rem;
    padding: 0 0.875rem;
    font-weight: 700;
    color: var(--maple-brand-primary);
    background: none;
    border: 2px solid var(--maple-brand-primary);
    border-radius: var(--maple-radius-sm);
  }
  button[aria-pressed="true"] {
    color: var(--maple-text-inverse);
    background: var(--maple-brand-primary);
  }
  button:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }
`

/**
 * Right after someone follows a proposal, each sub-issue it is associated with,
 * to follow too and hear about any proposal on it. One they already follow is
 * left out, and so is a proposal's that has none, as a budget.
 */
export function OfferSubIssues({
  court,
  subIssues
}: {
  court: number
  subIssues: readonly OfferedSubIssue[]
}) {
  const offered = subIssues.filter(({ id }) => subIssueToFollow(id))
  return offered.length > 0 ? (
    <Offers role="status">
      {offered.map(one => (
        <One key={one.id} court={court} subIssue={one} />
      ))}
    </Offers>
  ) : null
}

/** The same for a proposal whose sub-issues are read when they are needed. */
export function OfferSubIssuesOf({
  court,
  read
}: {
  court: number
  read: () => Promise<OfferedSubIssue[]>
}) {
  // Left out where they can't be read. The proposal is followed all the same.
  const { result } = useAsync(read, [])
  return result ? <OfferSubIssues court={court} subIssues={result} /> : null
}

function One({
  court,
  subIssue: { issue, id }
}: {
  court: number
  subIssue: OfferedSubIssue
}) {
  const { t } = useTranslation("issues")
  const uid = useAuth().user?.uid
  const name = usePartName()(issue, id, subIssueToFollow(id)?.name ?? null)
  const { following, loaded, justFollowed, toggle } = useFollowTopic(
    subIssueTopicName(court, id),
    async () => {
      const { loadParts } = await import("../getStarted/parts")
      const part = (await loadParts(issue, court)).find(part => part.id === id)
      await followSubIssue(uid, {
        court,
        issueId: issue,
        subIssueId: id,
        name,
        billIds: part?.numbers ?? []
      })
    },
    () => unfollowSubIssue(uid, { court, subIssueId: id }),
    true,
    name
  )
  // Said of one that was just followed here, and not of one followed before.
  if (!loaded || (following && !justFollowed)) return null
  return (
    <Offer>
      <span>{t(following ? "offer.done" : "offer.also", { name })}</span>
      <button
        type="button"
        aria-pressed={following}
        aria-label={t("offer.label", { name })}
        onClick={() => toggle()}
      >
        {following ? (
          <FollowingLabel label={t("offer.following")} />
        ) : (
          t("offer.follow")
        )}
      </button>
    </Offer>
  )
}
