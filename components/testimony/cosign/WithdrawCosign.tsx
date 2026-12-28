import { useTranslation } from "next-i18next"
import { useId, useState } from "react"
import { Alert, Button, Modal } from "react-bootstrap"
import { withdrawalRefusal } from "functions/src/testimony/cosign"
import { Testimony, withdrawCosign } from "components/db"
import { formatBillId } from "components/formatting"
import { useAppDispatch } from "components/hooks"
import { testimonyChangedElsewhere } from "components/publish/redux"
import { linkStyle, useBillCosignsFlag } from "./helpers"
import { useCosignParent } from "./useCosignParent"

/**
 * "Withdraw cosign" for the reader's own cosign, which asks before it does
 * anything. Shown only where the rules let them (`withdrawalRefusal`), so
 * nothing while the `billCosigns` flag is off. The question outlives the
 * button: withdrawing takes the cosign away while the answer still shows, so
 * a caller keeps this mounted and passes no `cosign` once there is none.
 */
export function WithdrawCosignButton({
  cosign,
  onWithdrawn
}: {
  cosign?: Testimony
  onWithdrawn?: () => void
}) {
  const { t } = useTranslation("testimony")
  const dispatch = useAppDispatch()
  const billCosigns = useBillCosignsFlag()
  const [asking, setAsking] = useState<Testimony>()
  const offered = cosign && !withdrawalRefusal(cosign, billCosigns)
  return (
    <>
      {offered && (
        <Button
          variant="link"
          className={`${linkStyle} text-secondary`}
          onClick={() => setAsking(cosign)}
        >
          {t("cosign.withdraw.button")}
        </Button>
      )}
      {asking && (
        <WithdrawCosignModal
          cosign={asking}
          onHide={() => setAsking(undefined)}
          onWithdrawn={() => {
            onWithdrawn?.()
            dispatch(testimonyChangedElsewhere())
          }}
        />
      )}
    </>
  )
}

/** Asks, says what withdrawing does, withdraws, and says it is done. */
export function WithdrawCosignModal({
  cosign,
  onHide,
  onWithdrawn
}: {
  cosign: Testimony
  onHide: () => void
  /** The cosign is off the record. */
  onWithdrawn?: () => void
}) {
  const { t } = useTranslation("testimony")
  const titleId = useId()
  const { parent } = useCosignParent(cosign)
  const [state, setState] = useState<"asking" | "busy" | "failed" | "done">(
    "asking"
  )
  const name = parent?.fullName || parent?.authorDisplayName
  const bill = formatBillId(cosign.billId)
  const busy = state === "busy"
  const done = state === "done"

  const withdraw = async () => {
    setState("busy")
    try {
      // One already gone, as from another tab, is as good as withdrawn.
      await withdrawCosign({ publicationId: cosign.id })
      setState("done")
      onWithdrawn?.()
    } catch {
      setState("failed")
    }
  }

  return (
    <Modal
      show
      // Not while it is on its way: closing would hide how it went.
      onHide={busy ? () => {} : onHide}
      backdrop={busy ? "static" : true}
      aria-labelledby={titleId}
      centered
    >
      <Modal.Header closeButton={!busy}>
        <Modal.Title id={titleId} as="h2" className="fs-5">
          {t(done ? "cosign.withdraw.doneTitle" : "cosign.withdraw.title")}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {done ? (
          <p className="mb-0" role="status">
            {t("cosign.withdraw.done")}
          </p>
        ) : (
          <>
            <p className="mb-2">
              {name
                ? t("cosign.withdraw.what", { name, bill })
                : t("cosign.withdraw.whatUnknown", { bill })}
            </p>
            <p className="mb-2">{t("cosign.withdraw.after")}</p>
            <p className="mb-0 text-body-secondary">
              {t("cosign.withdraw.kept")}
            </p>
            {state === "failed" && (
              <Alert variant="danger" className="mt-3 mb-0 py-2" role="alert">
                {t("cosign.withdraw.failed")}
              </Alert>
            )}
          </>
        )}
      </Modal.Body>
      <Modal.Footer>
        {done ? (
          <Button variant="primary" onClick={onHide}>
            {t("cosign.modal.done")}
          </Button>
        ) : (
          <>
            <Button
              variant="outline-secondary"
              onClick={onHide}
              disabled={busy}
            >
              {t("cosign.withdraw.keep")}
            </Button>
            <Button variant="primary" onClick={withdraw} disabled={busy}>
              {t(busy ? "cosign.withdraw.busy" : "cosign.withdraw.confirm")}
            </Button>
          </>
        )}
      </Modal.Footer>
    </Modal>
  )
}
