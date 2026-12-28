import { useReportTestimony } from "components/api/report"
import { Button } from "components/bootstrap"
import { Testimony } from "components/db"
import { Internal, maple, siteUrl } from "components/links"
import {
  ReportModal,
  RequestDeleteOwnTestimonyModal
} from "components/TestimonyCard/ReportModal"
import ReportToast from "components/TestimonyCard/ReportToast"
import { CosignActions } from "components/testimony/cosign/CosignActions"
import { isCosign } from "components/testimony/cosign/helpers"
import { ViewAttachment } from "components/ViewAttachment"
import { useTranslation } from "next-i18next"
import { useEffect, useState } from "react"
import { ToastContainer } from "react-bootstrap"

/** Copies the testimony's own page to the clipboard. */
function CopyLinkButton({
  testimony,
  name
}: {
  testimony: Testimony
  name: string
}) {
  const { t } = useTranslation("billPage")
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(timer)
  }, [copied])
  const url = siteUrl(maple.testimony({ publishedId: testimony.id }))
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      window.prompt(t("card.linkTo", { name }), url)
    }
  }
  return (
    <Button
      variant="link"
      className="text-secondary"
      onClick={copy}
      aria-label={t("card.linkTo", { name })}
      aria-live="polite"
    >
      {t(copied ? "card.copied" : "card.copyLink")}
    </Button>
  )
}

/** "Report" on a testimony, or on the reader's own a request to delete it. */
function ReportTestimony({
  testimony,
  isOwn
}: {
  testimony: Testimony
  isOwn: boolean
}) {
  const { t } = useTranslation(["billPage", "testimony"])
  const [isReporting, setIsReporting] = useState(false)
  const reportMutation = useReportTestimony()
  const didReport = reportMutation.isError || reportMutation.isSuccess
  return (
    <>
      <Button
        variant="link"
        className="text-secondary"
        onClick={() => setIsReporting(true)}
      >
        {t("billPage:card.report")}
      </Button>
      {isReporting &&
        (isOwn ? (
          <RequestDeleteOwnTestimonyModal
            onClose={() => setIsReporting(false)}
            onReport={report => reportMutation.mutate({ report, testimony })}
            isLoading={reportMutation.isLoading}
            cosign={isCosign(testimony)}
          />
        ) : (
          <ReportModal
            onClose={() => setIsReporting(false)}
            onReport={report => reportMutation.mutate({ report, testimony })}
            isLoading={reportMutation.isLoading}
            additionalInformationLabel="Additional information:"
            reasons={[
              t("testimony:reportModal.personalInformation"),
              t("testimony:reportModal.offensive"),
              t("testimony:reportModal.violent"),
              t("testimony:reportModal.spam"),
              t("testimony:reportModal.phishing")
            ]}
          />
        ))}
      {didReport && (
        <ToastContainer
          position="top-center"
          style={{ position: "fixed", top: 20, zIndex: 1 }}
        >
          <ReportToast isSuccessful={reportMutation.isSuccess} />
        </ToastContainer>
      )}
    </>
  )
}

/** What the bill page offers on any testimony: its own page and a link to it,
 * the attachment, reporting and cosigns. */
export function TestimonyActions({
  testimony,
  isOwn
}: {
  testimony: Testimony
  isOwn: boolean
}) {
  const { t } = useTranslation("billPage")
  return (
    <>
      <Internal href={maple.testimony({ publishedId: testimony.id })}>
        {t("billPage:card.moreDetails")}
      </Internal>
      <CopyLinkButton
        testimony={testimony}
        name={testimony.fullName || testimony.authorDisplayName}
      />
      {testimony.attachmentId && <ViewAttachment testimony={testimony} />}
      <ReportTestimony testimony={testimony} isOwn={isOwn} />
      <CosignActions testimony={testimony} isOwn={isOwn} />
    </>
  )
}
