import { useTranslation } from "next-i18next"
import { goesBySubIssues } from "../../functions/src/shared"
import { About } from "./IssueDetails"
import { SortedNote } from "./SortedNote"
import { sortedByHand } from "./subIssues"

/** The method, at the foot of the page, for a reader who wants it. Over it,
 * where the issue's bills are sorted one by one, that the sorting is a
 * draft. */
export function HowMade({
  court,
  issueKey
}: {
  court: number
  issueKey: string
}) {
  const { t } = useTranslation("issues")
  const byHand = sortedByHand(court, issueKey)
  return (
    <>
      {byHand && <SortedNote />}
      <About className="mt-4">
        <summary>{t("made.summary")}</summary>
        <p>{t("made.proposal")}</p>
        <p>{t("made.standing")}</p>
        <p>{t("made.local")}</p>
        <p>
          {t(
            byHand
              ? "made.sorted"
              : goesBySubIssues(court, issueKey)
              ? "made.sub_issues"
              : "made.hearings"
          )}
        </p>
        <p>{t("made.unheard")}</p>
        <p>{t("made.limits")}</p>
      </About>
    </>
  )
}
