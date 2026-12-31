import { useTranslation } from "next-i18next"
import { useCallback } from "react"
import {
  MANY_SUBJECTS,
  ONE_PERSON,
  OTHER_PART
} from "../../functions/src/shared"
import type { PartId } from "./address"

/** An issue's name inside a sentence: "housing", "technology, AI and
 * privacy". */
export const inSentence = (name: string) =>
  name.charAt(0).toLowerCase() + name.slice(1)

/** The name of a part of an issue: its own or, for the bills that fit no
 * sub-issue, those that cover many subjects and those not sorted yet, the
 * site's words. */
export const usePartName = () => {
  const { t } = useTranslation("issues")
  return useCallback(
    (issueKey: string, part: PartId, name?: string | null) =>
      name ??
      (part === OTHER_PART
        ? t("sub_issue.other.name", {
            issue: inSentence(t(`catalog.issues.${issueKey}`))
          })
        : part === MANY_SUBJECTS
        ? t("sub_issue.many.name")
        : part === ONE_PERSON
        ? t("label.one_person.name")
        : t("sub_issue.unsorted.name")),
    [t]
  )
}
