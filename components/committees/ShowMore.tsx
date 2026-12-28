import { useTranslation } from "next-i18next"
import { More } from "../issues/ProposalList"

/** Under a list that shows its first rows: shows the next ones. Nothing once
 * all of them are shown. */
export function ShowMore({
  total,
  shown,
  step,
  onShow
}: {
  total: number
  shown: number
  /** How many more at a time. */
  step: number
  onShow: (shown: number) => void
}) {
  const { t } = useTranslation("committees")
  const left = total - shown
  if (left <= 0) return null
  return (
    <More type="button" onClick={() => onShow(shown + step)}>
      {left > step
        ? t("more_left", { count: step, left })
        : t("more", { count: left })}
    </More>
  )
}
