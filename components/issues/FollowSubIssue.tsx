import { subIssueTopicName } from "../../functions/src/shared"
import {
  catchUpSubIssue,
  followSubIssue,
  SubIssueRef,
  unfollowSubIssue
} from "../shared/FollowingQueries"
import { FollowGroup } from "./FollowGroup"

/** Follows a sub-issue: every bill placed under it, now and as they come. It
 * can be followed before there are any. */
export const FollowSubIssue = ({
  subIssue,
  count,
  ended
}: {
  subIssue: SubIssueRef
  /** How many proposals are under it, as the page counts them. */
  count: number
  ended?: boolean
}) => (
  <FollowGroup
    words="sub_issue.follow"
    name={subIssue.name}
    topicName={subIssueTopicName(subIssue.court, subIssue.subIssueId)}
    billIds={subIssue.billIds}
    count={count}
    ended={ended}
    follow={uid => followSubIssue(uid, subIssue)}
    unfollow={uid => unfollowSubIssue(uid, subIssue)}
    catchUp={uid => catchUpSubIssue(uid, subIssue)}
  />
)
