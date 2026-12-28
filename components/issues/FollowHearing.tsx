import {
  catchUpHearing,
  followHearing,
  HearingRef,
  hearingTopicName,
  unfollowHearing
} from "../shared/FollowingQueries"
import { FollowGroup } from "./FollowGroup"

/** Follows a sub-issue: every bill a hearing heard, and the numbers those
 * moved to. This is the widest thing a reader can follow; an issue is too
 * broad to be worth its updates. */
export const FollowHearing = ({
  hearing,
  heardCount,
  ended
}: {
  hearing: HearingRef
  /** How many bills it heard, as the page counts them. */
  heardCount: number
  ended?: boolean
}) => (
  <FollowGroup
    words="hearing.follow"
    topicName={hearingTopicName(hearing)}
    billIds={hearing.billIds}
    count={heardCount}
    ended={ended}
    follow={uid => followHearing(uid, hearing)}
    unfollow={uid => unfollowHearing(uid, hearing)}
    catchUp={uid => catchUpHearing(uid, hearing)}
  />
)
