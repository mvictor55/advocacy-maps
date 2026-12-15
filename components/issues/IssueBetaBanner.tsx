import { useTranslation } from "next-i18next"
import { BetaBanner } from "../shared/BetaBanner"

/** The pilot's note across the top of an issue's page, as the conference
 * committee pages have theirs. */
export function IssueBetaBanner() {
  const { t } = useTranslation("issues")
  return <BetaBanner tagOnlyOnMobile>{t("beta_feedback")}</BetaBanner>
}
