import { useTranslation } from "next-i18next"
import { DottedInternal } from "../conference/styles"
import type { IssueKey } from "../getStarted/issues"
import { issueHref, PartId, partHref } from "./address"
import { usePartName } from "./usePartName"

/** A place on MAPLE: "Issue › Sub-issue", or the issue alone where a proposal
 * has none of its sub-issues. With several, all of them, equal. */
export function IssuePath({
  court,
  issue,
  parts
}: {
  court: number
  issue: IssueKey
  parts: { id: PartId; name?: string | null }[]
}) {
  const { t } = useTranslation("issues")
  const partName = usePartName()
  return (
    <>
      <DottedInternal href={issueHref(court, issue)}>
        {t(`catalog.issues.${issue}`)}
      </DottedInternal>
      {parts.map(({ id, name }, i) => (
        <span key={String(id)}>
          {/* Many of the names have a comma in them. */}
          {i > 0 ? "; " : " › "}
          <DottedInternal href={partHref(court, issue, id)}>
            {partName(issue, id, name)}
          </DottedInternal>
        </span>
      ))}
    </>
  )
}
