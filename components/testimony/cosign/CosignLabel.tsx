import { useTranslation } from "next-i18next"
import { Internal, maple } from "components/links"
import { useCosignParent } from "./useCosignParent"

/**
 * Says whose testimony a cosign signs, linked to that testimony. Nothing for
 * testimony that is not a cosign.
 */
export function CosignLabel({
  testimony,
  className = "mb-2"
}: {
  testimony: { cosignOfId?: string | null; cosignOfAuthorUid?: string | null }
  className?: string
}) {
  return testimony.cosignOfId ? (
    <Label testimony={testimony} className={className} />
  ) : null
}

function Label({
  testimony,
  className
}: {
  testimony: { cosignOfId?: string | null; cosignOfAuthorUid?: string | null }
  className: string
}) {
  const { t } = useTranslation("testimony")
  const { parent, gone } = useCosignParent(testimony)
  const name = parent?.fullName || parent?.authorDisplayName
  return (
    <p className={`${className} fw-semibold`} data-testid="cosign-label">
      {gone ? (
        t("cosign.labelGone")
      ) : (
        <Internal
          href={maple.testimony({ publishedId: testimony.cosignOfId! })}
        >
          {name ? t("cosign.label", { name }) : t("cosign.labelUnknown")}
        </Internal>
      )}
    </p>
  )
}
