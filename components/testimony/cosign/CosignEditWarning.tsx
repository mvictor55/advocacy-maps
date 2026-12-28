import { useTranslation } from "next-i18next"
import { Alert } from "react-bootstrap"
import type { Position, Testimony } from "components/db"

/**
 * Tells the author of testimony others have cosigned what publishing an edit
 * does to those cosigns, before they publish it: each cosigner is told, and a
 * change of sides starts the count again.
 */
export function CosignEditWarning({
  publication,
  position,
  className
}: {
  publication?: Testimony
  /** The position the edit takes. */
  position?: Position
  className?: string
}) {
  const { t } = useTranslation("testimony")
  const count = publication?.cosignCount ?? 0
  // On ballot questions and conferences nobody is told of an edit.
  if (!publication || !count) return null
  if (publication.ballotQuestionId || publication.conferenceId) return null
  const changesSides = !!position && position !== publication.position
  return (
    <Alert variant="warning" className={className} role="status">
      {changesSides ? (
        <>
          <p className="mb-2">
            {t(`cosign.editWarning.changes.${publication.position}`, { count })}
          </p>
          <p className="mb-0">{t("cosign.editWarning.startsAgain")}</p>
        </>
      ) : (
        <p className="mb-0">{t("cosign.editWarning.keeps", { count })}</p>
      )}
    </Alert>
  )
}
