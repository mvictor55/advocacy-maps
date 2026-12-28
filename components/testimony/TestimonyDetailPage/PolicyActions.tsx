import { Card, ListItem, ListItemProps } from "components/Card"
import type { Testimony } from "components/db"
import { dbService } from "components/db/api"
import { conferenceName } from "components/conference/types"
import { takesTestimony } from "functions/src/shared"
import { maple } from "components/links"
import { useFlags } from "components/featureFlags"
import { formatBillId } from "components/formatting"
import { formUrl } from "components/publish"
import { FC, ReactElement, useContext, useEffect, useState } from "react"
import { useCurrentTestimonyDetails } from "./testimonyDetailSlice"
import { useTranslation } from "next-i18next"
import { useRouter } from "next/router"
import { useAuth } from "components/auth"
import {
  askToSignIn,
  takeAsked,
  useSignInResumeFlag
} from "components/auth/signInResume"
import {
  ballotQuestionTopicName,
  billTopicName,
  followBallotQuestion,
  followBill,
  followsTopic,
  unfollowBallotQuestion,
  unfollowBill
} from "components/shared/FollowingQueries"
import { StyledImage } from "components/ProfilePage/StyledProfileComponents"
import { FollowContext } from "components/shared/FollowContext"
import { isActiveBallotQuestionPhase } from "components/ballotquestions/status"

interface PolicyActionsProps {
  className?: string
  isUser?: boolean
  /** The reader's own testimony on the bill (useOwnTestimony). */
  own?: Testimony | null
  isReporting: boolean
  setReporting: (boolean: boolean) => void
}

function formatBallotQuestionPolicyLabel(
  ballotQuestionId: string,
  ballotQuestion?: {
    title?: string | null
    description?: string | null
  } | null
) {
  const title = ballotQuestion?.title ?? ballotQuestion?.description
  return title
    ? `Ballot Question ${ballotQuestionId}: ${title}`
    : `Ballot Question ${ballotQuestionId}`
}

const PolicyActionItem: FC<React.PropsWithChildren<ListItemProps>> = props => (
  <ListItem action active={false} variant="secondary" {...props} />
)

export const PolicyActions: FC<React.PropsWithChildren<PolicyActionsProps>> = ({
  className,
  isUser,
  own,
  isReporting,
  setReporting
}) => {
  const { bill, revision, ballotQuestion, conference } =
      useCurrentTestimonyDetails(),
    billLabel = formatBillId(bill.id)
  const { notifications } = useFlags()

  const { user } = useAuth()
  const uid = user?.uid

  const router = useRouter()
  const resume = useSignInResumeFlag()

  const ballotQuestionId = revision.ballotQuestionId ?? undefined
  const ballotQuestionTopic = ballotQuestionId
    ? { court: bill.court, id: ballotQuestionId }
    : null
  const policyLabel = ballotQuestionTopic
    ? formatBallotQuestionPolicyLabel(ballotQuestionTopic.id, ballotQuestion)
    : billLabel
  const topicName = ballotQuestionTopic
    ? ballotQuestionTopicName(ballotQuestionTopic.court, ballotQuestionTopic.id)
    : billTopicName(bill.court, bill.id)

  const { followStatus, setFollowStatus } = useContext(FollowContext)
  const [canEditBallotQuestionTestimony, setCanEditBallotQuestionTestimony] =
    useState(!ballotQuestionId)

  useEffect(() => {
    uid
      ? followsTopic(uid, topicName).then(result => {
          setFollowStatus(prev => ({ ...prev, [topicName]: result }))
          // With signInResume on, a follow pressed while signed out is made
          // now that the reader is back and signed in, unless they turn out
          // to follow it already (components/auth/signInResume.ts).
          if (resume && takeAsked("follow", topicName) && !result)
            FollowClick().catch(() => undefined)
        })
      : null
    // `FollowClick` does the same for the same reader and topic.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, topicName, setFollowStatus, resume])

  useEffect(() => {
    if (!ballotQuestionId) {
      setCanEditBallotQuestionTestimony(true)
      return
    }

    if (ballotQuestion) {
      setCanEditBallotQuestionTestimony(
        isActiveBallotQuestionPhase(ballotQuestion.ballotStatus)
      )
      return
    }

    let active = true
    dbService()
      .getBallotQuestion({ id: ballotQuestionId })
      .then(ballotQuestion => {
        if (!active) return
        setCanEditBallotQuestionTestimony(
          !!ballotQuestion &&
            isActiveBallotQuestionPhase(ballotQuestion.ballotStatus)
        )
      })
      .catch(() => {
        if (active) setCanEditBallotQuestionTestimony(false)
      })

    return () => {
      active = false
    }
  }, [ballotQuestion, ballotQuestionId])

  const FollowClick = async () => {
    if (ballotQuestionTopic) {
      await followBallotQuestion(uid, ballotQuestionTopic)
    } else {
      await followBill(uid, bill)
    }
    setFollowStatus(prev => ({ ...prev, [topicName]: true }))
  }

  const UnfollowClick = async () => {
    if (ballotQuestionTopic) {
      await unfollowBallotQuestion(uid, ballotQuestionTopic)
    } else {
      await unfollowBill(uid, bill)
    }
    setFollowStatus(prev => ({ ...prev, [topicName]: false }))
  }

  const { t } = useTranslation("testimony")

  const isFollowing = followStatus[topicName]
  const isUnverified = !!user && !isUser && !user.emailVerified
  const text = isFollowing ? "Unfollow" : "Follow"
  const checkmark = isFollowing ? (
    <StyledImage src="/check-white.svg" alt="" />
  ) : null
  const handleClick = (event: React.MouseEvent<Element, MouseEvent>) => {
    event.preventDefault()
    if (!uid) {
      const currentPath = router.asPath
      router.push(
        resume
          ? askToSignIn({
              action: "follow",
              target: topicName,
              name: policyLabel,
              path: currentPath
            })
          : `/login?redirect=${encodeURIComponent(currentPath)}`
      )
      return
    }
    isFollowing ? UnfollowClick() : FollowClick()
  }

  const items: ReactElement[] = []
  if (notifications)
    items.push(
      <PolicyActionItem
        onClick={e => handleClick(e)}
        key="follow"
        billName={`${text} ${policyLabel}`}
      />
    )
  items.push(
    <PolicyActionItem
      key="report-testimony"
      billName={`Report Testimony`}
      onClick={() => setReporting(!isReporting)}
    />
  )
  // Conference testimony is written on the conference page, while it takes
  // testimony.
  if (revision.conferenceId) {
    if (conference && takesTestimony(conference))
      items.push(
        <PolicyActionItem
          key="add-testimony"
          billName={`${isUser ? "Edit" : "Add"} Your Input for ${conferenceName(
            conference
          )}`}
          href={maple.conference(conference)}
        />
      )
  } else if (isUser ? revision.cosignOfId : own?.cosignOfId) {
    // A cosign is the reader's testimony on the bill, and its note is edited
    // where the cosign is, not in the testimony form.
    if (!isUser && own)
      items.push(
        <PolicyActionItem
          key="your-cosign"
          billName={t("policyActions.yourCosign", { bill: policyLabel })}
          href={maple.testimony({ publishedId: own.id })}
        />
      )
  } else if (canEditBallotQuestionTestimony)
    items.push(
      <PolicyActionItem
        key="add-testimony"
        billName={
          isUnverified
            ? t("panel.unverifiedEmail.title")
            : `${isUser || own ? "Edit" : "Add"} Testimony for ${policyLabel}`
        }
        href={
          isUnverified
            ? `/profile?id=${uid}`
            : formUrl(bill.id, bill.court, "position", ballotQuestionId)
        }
      />
    )

  return (
    <Card
      className={className}
      header={t("policyActions.actions") ?? "Actions"}
      items={items}
    />
  )
}
