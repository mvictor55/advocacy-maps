import { useEffect, useState } from "react"
import { useAuth } from "../auth"
import {
  catchUpThread,
  followThread,
  ThreadRef,
  threadTopicName,
  threadTopicOf,
  unfollowThreads
} from "../shared/FollowingQueries"
import { FollowGroup } from "./FollowGroup"
import type { ProposalPart } from "./loadProposal"
import { OfferSubIssues } from "./OfferSubIssues"
import { shortTitle } from "./shortTitle"

/** How one proposal is followed across all of its bills, and those they go on
 * to, for its own page and for the page of a bill of it. */
export function useThreadGroup(thread: ThreadRef) {
  const uid = useAuth().user?.uid
  const [topicName, setTopicName] = useState(threadTopicName(thread))
  const own = thread.own.join(",")
  useEffect(() => {
    let current = true
    threadTopicOf(uid, thread)
      .then(topic => current && setTopicName(topic))
      // Unread, it is offered as any other is.
      .catch(() => undefined)
    return () => {
      current = false
    }
    // It is the same proposal while its bills are the same.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, thread.court, own])
  return {
    name: shortTitle(thread.title),
    topicName,
    billIds: thread.billIds,
    follow: (uid?: string) => followThread(uid, thread),
    unfollow: (uid?: string) => unfollowThreads(uid, thread),
    // Nothing is said of a bill that joined the proposal, as in the morning job
    // (functions/src/subIssues/updateProposalFollowers.ts): only of one that
    // its bills went into.
    catchUp: async (uid: string) =>
      (await catchUpThread(uid, thread, topicName)).filter(
        id => !thread.own.includes(id)
      )
  }
}

/** Follows one proposal from its page. */
export const FollowThread = ({
  thread,
  ended,
  words = "thread.follow",
  subIssues
}: {
  thread: ThreadRef
  ended?: boolean
  words?: string
  /** Those it is associated with, to offer once it is followed. */
  subIssues?: ProposalPart[]
}) => (
  <FollowGroup
    words={words}
    ended={ended}
    offer={
      subIssues && (
        <OfferSubIssues
          court={thread.court}
          subIssues={subIssues.flatMap(({ issue, id }) =>
            id ? [{ issue, id }] : []
          )}
        />
      )
    }
    {...useThreadGroup(thread)}
  />
)
