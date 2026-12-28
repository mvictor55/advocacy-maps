import { useTranslation } from "next-i18next"
import { useId } from "react"
import { Form } from "react-bootstrap"
import { Internal } from "components/links"
import type { FollowOnTestify as State } from "./useFollowOnTestify"

/** The box that follows the proposal once testimony on it is published, and
 * what is said in its place (useFollowOnTestify). */
export function FollowOnTestify({
  state: { shows, what, checked, setChecked },
  disabled = false,
  className
}: {
  state: State
  /** The testimony is on its way. */
  disabled?: boolean
  className?: string
}) {
  const { t } = useTranslation("testimony")
  const id = useId()
  if (!shows) return null
  if (shows === "box")
    return (
      <Form.Check
        id={id}
        type="checkbox"
        className={className}
        label={t(`followOnTestify.${what}.box`)}
        checked={checked}
        disabled={disabled}
        onChange={e => setChecked(e.target.checked)}
      />
    )
  return (
    <p
      className={className}
      role={shows === "following" ? undefined : "status"}
    >
      {t(`followOnTestify.${what}.${shows}`)}
      {shows !== "failed" && (
        <>
          {" "}
          <Internal href="/edit-profile/following">
            {t("followOnTestify.stop")}
          </Internal>
        </>
      )}
    </p>
  )
}
