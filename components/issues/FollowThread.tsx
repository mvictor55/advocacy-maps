import { useEffect, useState } from "react"
import { useAuth } from "../auth"
import {
  catchUpThread,
  followThread,
  ThreadRef,
  threadTopicName,
  threadTopicOf,
  unfollowThread
} from "../shared/FollowingQueries"
import { FollowGroup } from "./FollowGroup"
import { shortTitle } from "./shortTitle"

/** Follows one proposal across all of its bills, and those they go on to. */
export const FollowThread = ({
  thread,
  ended
}: {
  thread: ThreadRef
  ended?: boolean
}) => {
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
  return (
    <FollowGroup
      words="thread.follow"
      name={shortTitle(thread.title)}
      topicName={topicName}
      billIds={thread.billIds}
      ended={ended}
      follow={uid => followThread(uid, thread)}
      unfollow={uid => unfollowThread(uid, { court: thread.court, topicName })}
      catchUp={uid => catchUpThread(uid, thread, topicName)}
    />
  )
}
