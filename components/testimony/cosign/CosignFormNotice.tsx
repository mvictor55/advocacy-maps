import { useTranslation } from "next-i18next"
import { Button } from "react-bootstrap"
import { Internal, maple } from "components/links"
import { usePublishService } from "components/publish/hooks/usePublishService"
import { usePublishState } from "components/publish/hooks/usePublishState"

/**
 * Stands in for the testimony form when the reader's draft on the bill is a
 * cosign. A cosign they filed is edited from the bill page. One they started
 * and never filed can be set aside to write testimony of their own.
 */
export function CosignFormNotice() {
  const { t } = useTranslation("testimony")
  const { bill, publication } = usePublishState()
  const service = usePublishService()
  if (!bill) return null
  const filed = !!publication?.cosignOfId
  return (
    <div className="py-4" role="status">
      <p>{t(filed ? "cosign.form.published" : "cosign.form.unfinished")}</p>
      <div className="d-flex flex-wrap gap-2">
        <Internal
          className="btn btn-primary"
          href={maple.bill({ court: bill.court, id: bill.id })}
        >
          {t("cosign.form.back")}
        </Internal>
        {!filed && (
          <Button
            variant="outline-secondary"
            disabled={service?.discardDraft.loading}
            onClick={() => service?.discardDraft.execute()}
          >
            {t("cosign.form.writeOwn")}
          </Button>
        )}
      </div>
    </div>
  )
}
