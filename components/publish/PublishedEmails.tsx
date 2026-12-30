import { useTranslation } from "next-i18next"
import { useAsyncCallback } from "react-async-hook"
import { Alert } from "react-bootstrap"
import { LoadingButton } from "components/buttons"
import { Position } from "components/db"
import {
  EmailReview,
  EmailStatuses,
  TestimonyEmails,
  TestNotice,
  useTestimonyEmails
} from "components/testimonyEmails"
import { usePublishState } from "./hooks"
import { SectionHead } from "./SectionHead"

/** The emails for the form's testimony: as its fields stand, or, where
 * `published`, as it was published. */
export function usePublishEmails(published: boolean) {
  const { bill, ballotQuestionId, publication, ...draft } = usePublishState()
  const { position, content } = published && publication ? publication : draft
  const attachment = published ? publication?.attachmentId : draft.attachmentId
  return useTestimonyEmails(
    bill && !ballotQuestionId
      ? {
          court: bill.court,
          billId: bill.id,
          position: Position.guard(position) ? position : undefined,
          content: content ?? "",
          hasAttachment: !!attachment,
          publication,
          published
        }
      : undefined
  )
}

export const usePublishedEmails = () => usePublishEmails(true)

const KINDS = ["legislators", "committee"] as const

/** Under published testimony: where each approved email is, and those its
 * author hasn't sent, to send now. */
export function PublishedEmails({
  emails,
  className
}: {
  emails: TestimonyEmails
  className?: string
}) {
  const { t } = useTranslation("testimony")
  const { publication } = usePublishState()
  const send = useAsyncCallback(emails.approve)
  const left = KINDS.filter(kind => !emails.asked(kind))
  const canSend = left.some(kind => emails.plan?.[kind].ready)
  return (
    <div className={className}>
      <SectionHead>
        <h3>{t("emails.title")}</h3>
      </SectionHead>
      {emails.refused && (
        <Alert variant="danger" role="alert">
          {t("emails.refused")}
        </Alert>
      )}
      <EmailStatuses
        records={emails.records}
        version={publication?.version}
        className="mb-4"
      />
      {left.length > 0 && (
        <>
          {canSend && emails.sending === "on" && <p>{t("emails.later")}</p>}
          <EmailReview
            emails={emails}
            kinds={[...left]}
            testimony={publication?.content ?? ""}
            disabled={send.loading}
          />
          {canSend && emails.sending === "on" && (
            <LoadingButton
              className="form-navigation-btn mt-3"
              variant="danger"
              loading={send.loading}
              disabled={!emails.on.length}
              onClick={() => void send.execute()}
            >
              {t("emails.send", { count: Math.max(1, emails.on.length) })}
            </LoadingButton>
          )}
        </>
      )}
    </div>
  )
}
