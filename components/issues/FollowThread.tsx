import {
  catchUpThread,
  followThread,
  ThreadRef,
  threadTopicName,
  unfollowThread
} from "../shared/FollowingQueries"
import { FollowGroup } from "./FollowGroup"

/** Follows one proposal across all of its bill numbers. */
export const FollowThread = ({
  thread,
  ended
}: {
  thread: ThreadRef
  ended?: boolean
}) => (
  <FollowGroup
    words="thread.follow"
    topicName={threadTopicName(thread)}
    billIds={thread.billIds}
    ended={ended}
    follow={uid => followThread(uid, thread)}
    unfollow={uid => unfollowThread(uid, thread)}
    catchUp={uid => catchUpThread(uid, thread)}
  />
)
