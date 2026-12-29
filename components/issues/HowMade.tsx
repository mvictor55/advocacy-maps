import { useTranslation } from "next-i18next"
import { goesBySubIssues, showsRecord } from "../../functions/src/shared"
import { About } from "./IssueDetails"
import { SortedNote } from "./SortedNote"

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
  const bySubject = goesBySubIssues(court)
  return (
    <>
      {bySubject && <SortedNote />}
      <About className="mt-4">
        <summary>{t("made.summary")}</summary>
        {bySubject ? (
          <>
            <p>{t("made.committee")}</p>
            <p>{t("made.sorted")}</p>
            {showsRecord(issueKey) && <p>{t("made.record")}</p>}
          </>
        ) : (
          <p>{t("made.hearings")}</p>
        )}
        <p>{t("made.unheard")}</p>
        {bySubject && <p>{t("made.unsorted")}</p>}
        <p>{t("made.proposal")}</p>
        <p>{t("made.standing")}</p>
        <p>{t("made.local")}</p>
        <p>{t("made.limits")}</p>
      </About>
    </>
  )
}
