import clsx from "clsx"
import { External, maple } from "components/links"
import { useRouter } from "next/router"
import { useCallback, useState } from "react"
import styled from "styled-components"
import { Button, Modal } from "../bootstrap"
import { useAppDispatch } from "../hooks"
import {
  useFormRedirection,
  usePublishMode,
  usePublishState,
  useTestimonyEmail
} from "./hooks"
import * as nav from "./NavigationButtons"
import { setShowThankYou } from "./redux"
import { SelectRecipients } from "./SelectRecipients"
import { SendEmailButton } from "./SendEmailButton"
import { StepHeader } from "./StepHeader"
import { YourTestimony } from "./TestimonyPreview"
import { useTranslation } from "next-i18next"
import { useSending } from "components/testimonyEmails"
import { PublishedEmails, usePublishedEmails } from "./PublishedEmails"

/** Allow sharing a user's published testimony. */
export const ShareTestimony = styled(({ ...rest }) => {
  useFormRedirection()
  const isBallotQuestion = usePublishMode() === "ballotQuestion"
  const mapleSends = useSending() !== "off"
  const { t } = useTranslation("testimony")
  if (isBallotQuestion) return null
  if (mapleSends)
    return (
      <div {...rest}>
        <StepHeader>{t("publish.shareHeader")}</StepHeader>
        <SharedByMaple />
      </div>
    )
  return (
    <div {...rest}>
      <StepHeader>{t("publish.shareHeader")}</StepHeader>
      <SelectRecipients className="mt-4" />
      <YourTestimony type="published" className="mt-4" />
      <nav.FormNavigation right={<ShareButtons />} />
    </div>
  )
})``

/** The emails MAPLE sends for testimony already published, and where each
 * is. Its own component, so nothing is read for them where MAPLE sends none. */
const SharedByMaple = () => {
  const emails = usePublishedEmails()
  return (
    <>
      <PublishedEmails emails={emails} className="mt-4" />
      <YourTestimony type="published" className="mt-4" />
      <nav.FormNavigation right={<FinishedButton />} />
    </>
  )
}

const EmailHelp = (props: { className?: string }) => {
  const { t } = useTranslation("testimony")
  return (
    <External
      href="https://www.makeuseof.com/tag/how-to-change-the-default-email-program-for-mailto-links/"
      {...props}
    >
      {t("publish.emailHelp")}
    </External>
  )
}

const useRedirectToPolicy = () => {
  const { bill, ballotQuestionId } = usePublishState()
  const router = useRouter()
  const dispatch = useAppDispatch()
  return useCallback(() => {
    dispatch(setShowThankYou(true))
    router.push(
      ballotQuestionId
        ? maple.ballotQuestion({ id: ballotQuestionId })
        : maple.bill(bill!)
    )
  }, [ballotQuestionId, bill, dispatch, router])
}

/** Thanks the author and goes back to what they testified on. */
export const FinishedButton = () => {
  const { t } = useTranslation("testimony")
  const { ballotQuestionId } = usePublishState()
  const redirectToPolicy = useRedirectToPolicy()
  return (
    <Button
      variant="success"
      className="form-navigation-btn text-white"
      onClick={redirectToPolicy}
    >
      {ballotQuestionId
        ? t("publish.finishedBackToBallotQuestion")
        : t("publish.finishedBackToBill")}
    </Button>
  )
}

export const ShareButtons = ({
  initialSent = false
}: {
  initialSent?: boolean
}) => {
  const { share } = usePublishState()
  const redirectToPolicy = useRedirectToPolicy()
  const [sent, setSent] = useState(initialSent)

  const buttons = []

  if (share.recipients.length > 0) {
    buttons.push(
      <SendEmailButton
        key="send-email"
        className="form-navigation-btn"
        onClick={() => setSent(true)}
      />
    )
  } else if (!share.loading && !sent) {
    buttons.push(
      <FinishWithoutEmailing
        key="finish-without-saving"
        onConfirm={redirectToPolicy}
      />
    )
  }

  if (sent) {
    buttons.push(<FinishedButton key="finished" />)
  }

  return (
    <div className="d-flex flex-column align-items-end">
      {sent && <EmailHelp className="mb-2 text-info" />}
      <div className="d-flex flex-column gap-2 flex-wrap">{buttons}</div>
    </div>
  )
}

export function FinishWithoutEmailing({
  onConfirm
}: {
  onConfirm: () => void
}) {
  const { t } = useTranslation("testimony")
  const [show, setShow] = useState(false)
  const onHide = () => setShow(false)
  return (
    <>
      <Button
        variant="outline-secondary"
        className="form-navigation-btn"
        onClick={() => setShow(true)}
      >
        {t("publish.finishWithoutEmailing")}
      </Button>
      <Modal
        show={show}
        onHide={onHide}
        aria-labelledby="sign-in-modal"
        centered
      >
        <Modal.Header>
          <Modal.Title id="sign-in-modal">
            {t("publish.finishWithoutEmailingQuestion")}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>{t("publish.finishWithoutEmailingBody")}</p>
        </Modal.Body>
        <Modal.Footer className="p-2">
          <Button variant="outline-danger" onClick={onConfirm}>
            {t("publish.finishWithoutEmailingConfirm")}
          </Button>
          <Button variant="secondary" onClick={onHide}>
            {t("publish.continueSharing")}
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  )
}
