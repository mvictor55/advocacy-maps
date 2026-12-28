import {
  catchUpHearing,
  followHearing,
  HearingRef,
  hearingTopicName,
  unfollowHearing
} from "../shared/FollowingQueries"
import { FollowGroup } from "./FollowGroup"
import { namesOfHearing } from "./hearingNames"

/** Follows a hearing, the sub-issue of a session that goes by those: every
 * bill it heard, and the numbers those moved to. This is the widest thing a
 * reader can follow; an issue is too broad to be worth its updates. */
export const FollowHearing = ({
  hearing,
  heardCount,
  ended,
  also
}: {
  hearing: HearingRef
  /** How many bills it heard, as the page counts them. */
  heardCount: number
  ended?: boolean
  /** What becomes of it next session, where it goes on. */
  also?: string
}) => (
  <FollowGroup
    words="hearing.follow"
    // As its page heads it: by its plain name, where it has one.
    name={
      namesOfHearing({ id: hearing.hearingId, label: hearing.name }).name ??
      hearing.name
    }
    topicName={hearingTopicName(hearing)}
    billIds={hearing.billIds}
    count={heardCount}
    ended={ended}
    also={also}
    follow={uid => followHearing(uid, hearing)}
    unfollow={uid => unfollowHearing(uid, hearing)}
    catchUp={uid => catchUpHearing(uid, hearing)}
  />
)
