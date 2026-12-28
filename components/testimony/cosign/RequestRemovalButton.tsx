import { useTranslation } from "next-i18next"
import { useState } from "react"
import { Button, ToastContainer } from "react-bootstrap"
import { useReportTestimony } from "components/api/report"
import { Testimony } from "components/db"
import { RequestDeleteOwnTestimonyModal } from "components/TestimonyCard/ReportModal"
import ReportToast from "components/TestimonyCard/ReportToast"
import { linkStyle } from "./helpers"

/**
 * "Ask to remove" on the reader's own cosign: the request form testimony has,
 * which a moderator decides. For the panel beside the bill, as a cosign with
 * no note has no card in the bill's list to ask from.
 */
export function RequestRemovalButton({ cosign }: { cosign: Testimony }) {
  const { t } = useTranslation("testimony")
  const [asking, setAsking] = useState(false)
  const request = useReportTestimony()
  return (
    <>
      <Button
        variant="link"
        className={`${linkStyle} text-secondary`}
        onClick={() => setAsking(true)}
      >
        {t("cosign.askToRemove")}
      </Button>
      {asking && (
        <RequestDeleteOwnTestimonyModal
          cosign
          onClose={() => setAsking(false)}
          onReport={report => request.mutate({ report, testimony: cosign })}
          isLoading={request.isLoading}
        />
      )}
      {(request.isError || request.isSuccess) && (
        <ToastContainer
          position="top-center"
          style={{ position: "fixed", top: 20, zIndex: 1 }}
        >
          <ReportToast isSuccessful={request.isSuccess} />
        </ToastContainer>
      )}
    </>
  )
}
