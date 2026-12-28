import { useTranslation } from "next-i18next"
import { About } from "./IssueDetails"

/** The method, at the foot of the page, for a reader who wants it. */
export function HowMade({
  sorted = false
}: {
  /** Whether the session's sub-issues are MAPLE's list, not its hearings. */
  sorted?: boolean
}) {
  const { t } = useTranslation("issues")
  return (
    <About className="mt-4">
      <summary>{t("made.summary")}</summary>
      <p>{t("made.proposal")}</p>
      <p>{t("made.standing")}</p>
      <p>{t("made.local")}</p>
      <p>{t(sorted ? "made.sub_issues" : "made.hearings")}</p>
      <p>{t("made.unheard")}</p>
      <p>{t("made.limits")}</p>
    </About>
  )
}
