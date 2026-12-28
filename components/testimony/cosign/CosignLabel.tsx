import { useTranslation } from "next-i18next"
import { carriesOver } from "functions/src/testimony/cosign"
import { useAuth } from "components/auth"
import { Internal, maple } from "components/links"
import { useCosignParent } from "./useCosignParent"

type Labelled = {
  authorUid?: string
  cosignOfId?: string | null
  cosignOfAuthorUid?: string | null
  /** The version of that testimony that was signed. */
  cosignOfVersion?: number | null
}

/**
 * Says whose testimony a cosign signs, linked to that testimony, and, where
 * that has been edited since, says so with a link to the version they signed.
 * Nothing for testimony that is not a cosign.
 */
export function CosignLabel({
  testimony,
  className = "mb-2"
}: {
  testimony: Labelled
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
  testimony: Labelled
  className: string
}) {
  const { t } = useTranslation("testimony")
  const { parent, gone } = useCosignParent(testimony)
  const uid = useAuth().user?.uid
  const who = uid && uid === testimony.authorUid ? "you" : "they"
  const name = parent?.fullName || parent?.authorDisplayName
  const publishedId = testimony.cosignOfId!
  const signed = testimony.cosignOfVersion
  const edited = !!parent && !!signed && signed < parent.version
  return (
    <div className={className}>
      <p className="mb-0 fw-semibold" data-testid="cosign-label">
        {gone ? (
          t("cosign.labelGone")
        ) : (
          <Internal href={maple.testimony({ publishedId })}>
            {name ? t("cosign.label", { name }) : t("cosign.labelUnknown")}
          </Internal>
        )}
      </p>
      {edited && (
        <p className="mb-0 small" data-testid="cosign-edited">
          <Internal href={maple.testimony({ publishedId, version: signed })}>
            {t(`cosign.edited.${who}`)}
          </Internal>
          {!carriesOver(testimony, parent) &&
            `. ${t(`cosign.changedSides.${who}`)}`}
        </p>
      )}
    </div>
  )
}
