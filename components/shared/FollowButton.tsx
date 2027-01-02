import { faXmark } from "@fortawesome/free-solid-svg-icons"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { StyledImage } from "components/ProfilePage/StyledProfileComponents"
import { useTranslation } from "next-i18next"
import { useRouter } from "next/router"
import { useEffect, useContext, useMemo, useState } from "react"
import { Button } from "react-bootstrap"
import { useAuth } from "../auth"
import {
  askToSignIn,
  takeAsked,
  useSignInResumeFlag
} from "../auth/signInResume"
import { BallotQuestion, Bill } from "../db"
import {
  followsTopic,
  followBill,
  followProfile,
  unfollowBill,
  unfollowProfile,
  billTopicName,
  profileTopicName,
  ballotQuestionTopicName,
  followBallotQuestion,
  unfollowBallotQuestion,
  ConferenceRef,
  conferenceTopicName,
  followConference,
  unfollowConference
} from "./FollowingQueries"
import { FollowContext } from "./FollowContext"
import { Modal } from "components/bootstrap"
import { FillButton, OutlineButton } from "components/buttons"
import { formatBillId } from "components/formatting"

export function FollowUserButton({
  profileId,
  confirmFollow,
  confirmUnfollow,
  userName
}: {
  profileId: string
  confirmFollow?: boolean
  confirmUnfollow?: boolean
  userName?: string
}) {
  const uid = useAuth().user?.uid
  return (
    <BaseFollowButton
      topicName={profileTopicName(profileId)}
      followAction={() => followProfile(uid, profileId)}
      unfollowAction={() => unfollowProfile(uid, profileId)}
      confirmFollow={confirmFollow}
      confirmUnfollow={confirmUnfollow}
      displayName={userName}
    />
  )
}

export function FollowBillButton({
  bill,
  confirmFollow,
  confirmUnfollow
}: {
  bill: Bill
  confirmFollow?: boolean
  confirmUnfollow?: boolean
}) {
  const uid = useAuth().user?.uid
  return (
    <BaseFollowButton
      topicName={billTopicName(bill.court, bill.id)}
      followAction={() => followBill(uid, bill)}
      unfollowAction={() => unfollowBill(uid, bill)}
      confirmFollow={confirmFollow}
      confirmUnfollow={confirmUnfollow}
      displayName={useTranslation("testimony").t("bill", {
        billId: formatBillId(bill.id)
      })}
      large
    />
  )
}

/**
 * Whether the reader follows a topic, shared through FollowContext so every
 * control for the topic agrees, and a toggle that sends a signed-out reader
 * to log in first. `loaded` is false until a signed-in reader's status is
 * read.
 */
export function useFollowTopic(
  topicName: string,
  followAction: () => Promise<void>,
  unfollowAction: () => Promise<void>,
  /** False skips reading the follow status, for a control that can't show. */
  enabled = true,
  /** What it follows, for the log-in page to name to a signed-out reader. */
  name?: string
) {
  const uid = useAuth().user?.uid
  const router = useRouter()
  const resume = useSignInResumeFlag()
  const { followStatus, setFollowStatus } = useContext(FollowContext)
  const [justFollowed, setJustFollowed] = useState(false)

  useEffect(() => {
    if (!uid || !enabled) return
    followsTopic(uid, topicName).then(result => {
      setFollowStatus(prev => ({ ...prev, [topicName]: result }))
      // With signInResume on, a follow pressed while signed out is made now
      // that the reader is back and signed in, unless they turn out to
      // follow it already (components/auth/signInResume.ts). One that can't
      // be made is left unfollowed, with the button there to press.
      if (resume && takeAsked("follow", topicName) && !result)
        follow().catch(() => undefined)
    })
    // `follow` does the same for the same reader and topic.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, topicName, setFollowStatus, enabled, resume])

  const follow = async () => {
    await followAction()
    setFollowStatus(prev => ({ ...prev, [topicName]: true }))
    setJustFollowed(true)
  }

  const unfollow = async () => {
    await unfollowAction()
    setFollowStatus(prev => ({ ...prev, [topicName]: false }))
    setJustFollowed(false)
  }

  const following = !!uid && !!followStatus[topicName]
  const loaded = !uid || topicName in followStatus

  const toggle = () => {
    if (!uid) {
      router.push(
        resume
          ? askToSignIn({
              action: "follow",
              target: topicName,
              name,
              path: router.asPath
            })
          : `/login?redirect=${encodeURIComponent(router.asPath)}`
      )
      return
    }
    return following ? unfollow() : follow()
  }

  return {
    following,
    loaded,
    // Whether they followed it here, on this visit to the page: by this
    // control, or by one pressed before they signed in.
    justFollowed: following && justFollowed,
    follow,
    unfollow,
    toggle
  }
}

/** "Following" with the check, as a mask in the text's colour, turning to
 * "Unfollow" with an x on hover or focus (styles/globals.css, under
 * `.follow-button`). */
export function FollowingLabel({ label }: { label: string }) {
  const { t } = useTranslation("profile")
  return (
    <>
      <span className="follow-label-following">
        {label}
        <span className="follow-check-mask" aria-hidden="true" />
      </span>
      <span className="follow-label-unfollow">
        {t("button.unfollow")}
        <FontAwesomeIcon
          icon={faXmark}
          className="follow-x"
          aria-hidden="true"
        />
      </span>
    </>
  )
}

export const BaseFollowButton = ({
  topicName,
  followAction,
  unfollowAction,
  hide,
  confirmFollow = false,
  confirmUnfollow = false,
  displayName = "",
  large = false
}: {
  topicName: string
  followAction: () => Promise<void>
  unfollowAction: () => Promise<void>
  hide?: boolean
  confirmFollow?: boolean
  confirmUnfollow?: boolean
  displayName?: string
  /** Keep the full-size button (the bill page's). Elsewhere it is set like
   * the sort control (styles/globals.css). */
  large?: boolean
}) => {
  const { t } = useTranslation(["profile"])

  const [modalAction, setModalAction] = useState<"follow" | "unfollow" | null>(
    null
  )
  const {
    following: isFollowing,
    follow: FollowClick,
    unfollow: UnfollowClick,
    toggle
  } = useFollowTopic(
    topicName,
    followAction,
    unfollowAction,
    true,
    displayName || undefined
  )

  const handleClick = (event: any) => {
    event.preventDefault()
    toggle()
  }

  return (
    <>
      {!hide && (
        <div className={`follow-button ${large ? "follow-button-large" : ""}`}>
          <Button
            onClick={handleClick}
            className={`btn btn-lg py-1 ${
              isFollowing ? "follow-button-following" : ""
            }`}
            // A toggle, pressed while following, so a screen reader hears that
            // pressing it again unfollows as well as reading "Following".
            aria-pressed={isFollowing}
          >
            {!isFollowing && t("button.follow")}
            {isFollowing && <FollowingLabel label={t("button.following")} />}
          </Button>
        </div>
      )}
      <ConfirmFollowModal
        action={modalAction}
        displayName={displayName}
        onCancel={() => setModalAction(null)}
        onConfirm={() =>
          modalAction === "follow" ? FollowClick() : UnfollowClick()
        }
      />
    </>
  )
}

function ConfirmFollowModal({
  action,
  displayName,
  onCancel,
  onConfirm
}: {
  action: "follow" | "unfollow" | null
  displayName: string
  onCancel: () => void
  onConfirm: () => void | Promise<void>
}) {
  const { t } = useTranslation("common")

  const title = useMemo(
    () => (action === "unfollow" ? t("button.unfollow") : t("button.follow")),
    [action, t]
  )

  const message = useMemo(
    () => t(`confirmation.${action}Message`, { displayName }),
    [action, displayName, t]
  )

  return (
    <Modal
      show={action !== null}
      onHide={onCancel}
      aria-labelledby="follow-modal"
      centered
    >
      <Modal.Header closeButton>
        <Modal.Title id="follow-modal">{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body className="ms-auto me-auto p-3">
        <div className="d-flex flex-wrap text-center px-5">{message}</div>
        <div className="d-flex gap-3 px-2 col-6 mt-4 mr-4">
          <OutlineButton
            className="col-3 ms-auto"
            onClick={onCancel}
            label={t("confirmation.no")}
          />
          <FillButton
            className="col-3 me-auto"
            onClick={onConfirm}
            label={t("confirmation.yes")}
          />
        </div>
      </Modal.Body>
    </Modal>
  )
}

export function FollowBallotQuestionButton({
  ballotQuestion
}: {
  ballotQuestion: BallotQuestion
}) {
  const uid = useAuth().user?.uid
  const topicName = ballotQuestionTopicName(
    ballotQuestion.court,
    ballotQuestion.id
  )
  return (
    <BaseFollowButton
      topicName={topicName}
      followAction={() => followBallotQuestion(uid, ballotQuestion)}
      unfollowAction={() => unfollowBallotQuestion(uid, ballotQuestion)}
    />
  )
}

export function FollowConferenceTopicButton({
  conference,
  confirmUnfollow
}: {
  conference: ConferenceRef
  confirmUnfollow?: boolean
}) {
  const uid = useAuth().user?.uid
  return (
    <BaseFollowButton
      topicName={conferenceTopicName(conference.court, conference.id)}
      followAction={() => followConference(uid, conference)}
      unfollowAction={() => unfollowConference(uid, conference)}
      confirmUnfollow={confirmUnfollow}
    />
  )
}
