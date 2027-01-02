import { useTranslation } from "next-i18next"
import { ReactNode, useEffect, useState } from "react"
import styled from "styled-components"
import { FOLLOW_PLACE } from "../../functions/src/shared"
import { useAuth } from "../auth"
import { formatBillId } from "../formatting"
import { useFollowTopic } from "../shared/FollowButton"

const Button = styled.button`
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  margin-top: 0.75rem;
  padding: 0 1.125rem;
  font-family: var(--maple-font-heading);
  font-size: 0.9375rem;
  font-weight: 700;
  color: var(--maple-brand-primary);
  background: var(--maple-surface-base);
  border: 2px solid var(--maple-brand-primary);
  border-radius: var(--maple-radius-sm);

  &[aria-pressed="true"] {
    color: var(--maple-text-inverse);
    background: var(--maple-brand-primary);
  }
  &:focus-visible {
    outline: 2px solid var(--maple-focus-ring);
    outline-offset: 2px;
  }
`

/** Where a notice's link to unfollow lands, clear of the site's bar. */
const Place = styled.div`
  scroll-margin-top: 6rem;
`

const Note = styled.p`
  margin: 0.5rem 0 0;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: var(--maple-text-muted);
`

type Group = {
  /** What it is called, for the log-in page to name. */
  name?: string
  topicName: string
  billIds: string[]
  follow: (uid: string | undefined) => Promise<void>
  unfollow: (uid: string | undefined) => Promise<void>
  /** Brings its follower up to date, and returns the bills to tell them of. */
  catchUp: (uid: string) => Promise<string[]>
}

/** Whether the reader follows many bills as one, and how to. A follower who
 * opens the page after it has gained a bill is brought up to date: `gained` has
 * those to tell them of. */
export function useFollowGroup({
  name,
  topicName,
  billIds,
  follow,
  unfollow,
  catchUp
}: Group) {
  const uid = useAuth().user?.uid
  const followed = useFollowTopic(
    topicName,
    () => follow(uid),
    () => unfollow(uid),
    true,
    name
  )
  const { following } = followed
  const [gained, setGained] = useState<string[]>([])
  const numbers = billIds.join(",")
  useEffect(() => {
    if (!uid || !following) return
    let current = true
    catchUp(uid)
      .then(added => current && added.length > 0 && setGained(added))
      // One that can't be brought up to date stays as it was followed.
      .catch(() => undefined)
    return () => {
      current = false
    }
    // It is the same thing to follow while its numbers are the same.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, following, numbers])
  return { ...followed, gained }
}

/**
 * Follows many bills as one: a proposal or a sub-issue, by each of
 * its bill numbers, since MAPLE sends updates by bill number
 * (shared/FollowingQueries.tsx). A follower who opens the page after it has
 * gained a number is brought up to date, and told of it. A visitor
 * who isn't signed in is sent to sign in, as the site's other follow buttons
 * do. What ended with its session has no more updates to send, so only a
 * follower sees the button then, to unfollow.
 */
export function FollowGroup({
  words,
  count,
  ended = false,
  offer,
  ...group
}: Group & {
  /** Where its wording is in issues.json: "thread.follow". */
  words: string
  /** How many bills the note says, where that is not every number. */
  count?: number
  ended?: boolean
  /** What to offer right after someone follows it. */
  offer?: ReactNode
}) {
  const { t } = useTranslation("issues")
  const { following, loaded, justFollowed, toggle, gained } =
    useFollowGroup(group)
  const bills = count ?? group.billIds.length

  if (ended && !following) return null
  return (
    <Place id={FOLLOW_PLACE}>
      <Button
        type="button"
        aria-pressed={following}
        disabled={!loaded}
        onClick={() => toggle()}
      >
        {t(following ? `${words}.following` : `${words}.follow`)}
      </Button>
      {!ended && (
        <Note>
          {bills > 0
            ? t(`${words}.note`, { count: bills })
            : t(`${words}.none`)}
        </Note>
      )}
      {!ended && justFollowed && offer}
      {gained.length > 0 && (
        <Note role="status">
          {t(`${words}.gained`, {
            count: gained.length,
            bills: gained.map(formatBillId).join(", ")
          })}
        </Note>
      )}
    </Place>
  )
}
