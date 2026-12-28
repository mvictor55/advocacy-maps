import { useTranslation } from "next-i18next"
import { Modal } from "react-bootstrap"
import styled from "styled-components"
import { FeedbackPanel } from "./FeedbackPanel"
import { PageContext } from "./types"
import { FeedbackForm } from "./useFeedbackForm"

/* The site's own blue header and white close button (styles/bootstrap.scss),
   over a white body. */
const Dialog = styled(Modal)`
  .modal-content {
    background: var(--maple-surface-base);
  }
  .modal-title {
    font-family: var(--maple-font-heading);
    font-size: 1.25rem;
    font-weight: 700;
  }
  .modal-body {
    padding: 1.25rem;
  }
`

/** The feedback form over whatever page the person is on; the whole screen on
 * a phone. */
export default function FeedbackDialog({
  show,
  onClose,
  feedback,
  context
}: {
  show: boolean
  onClose: () => void
  feedback: FeedbackForm
  context: PageContext
}) {
  const { t } = useTranslation("common", { keyPrefix: "site_feedback" })
  return (
    <Dialog
      show={show}
      onHide={onClose}
      fullscreen="sm-down"
      aria-labelledby="feedback-title"
      // A click outside must not close a half-written message.
      backdrop="static"
    >
      <Modal.Header closeButton>
        <Modal.Title id="feedback-title" as="h2">
          {t("title")}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <FeedbackPanel
          feedback={feedback}
          context={context}
          onClose={onClose}
        />
      </Modal.Body>
    </Dialog>
  )
}
