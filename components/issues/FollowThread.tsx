import { useTranslation } from "next-i18next"
import { useEffect, useState } from "react"
import styled from "styled-components"
import { useAuth } from "../auth"
import { formatBillId } from "../formatting"
import { useFollowTopic } from "../shared/FollowButton"
import {
  catchUpThread,
  followThread,
  ThreadRef,
  threadTopicName,
  unfollowThread
} from "../shared/FollowingQueries"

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

const Note = styled.p`
  margin: 0.5rem 0 0;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: var(--maple-text-muted);
`

/**
 * Follows a thread: each of its bill numbers, since MAPLE sends updates by
 * bill number (shared/FollowingQueries.tsx). A follower who opens the page
 * after the thread has moved is brought up to date, and told which numbers
 * were added. A visitor who isn't signed in is sent to sign in, as the
 * site's other follow buttons do. A proposal that ended with its session has
 * no more updates to send, so only a follower sees the button, to unfollow.
 */
export function FollowThread({
  thread,
  ended = false
}: {
  thread: ThreadRef
  ended?: boolean
}) {
  const { t } = useTranslation("issues")
  const uid = useAuth().user?.uid
  const { following, loaded, toggle } = useFollowTopic(
    threadTopicName(thread),
    () => followThread(uid, thread),
    () => unfollowThread(uid, thread)
  )

  const [gained, setGained] = useState<string[]>([])
  const numbers = thread.billIds.join(",")
  useEffect(() => {
    if (!uid || !following) return
    let current = true
    catchUpThread(uid, thread)
      .then(added => current && added.length > 0 && setGained(added))
      // A thread that can't be brought up to date stays as it was followed.
      .catch(() => undefined)
    return () => {
      current = false
    }
    // The thread is the same thread while its numbers are.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, following, numbers])

  if (ended && !following) return null
  return (
    <div>
      <Button
        type="button"
        aria-pressed={following}
        disabled={!loaded}
        onClick={() => toggle()}
      >
        {t(following ? "thread.follow.following" : "thread.follow.follow")}
      </Button>
      {!ended && (
        <Note>{t("thread.follow.note", { count: thread.billIds.length })}</Note>
      )}
      {gained.length > 0 && (
        <Note role="status">
          {t("thread.follow.gained", {
            count: gained.length,
            bills: gained.map(formatBillId).join(", ")
          })}
        </Note>
      )}
    </div>
  )
}
