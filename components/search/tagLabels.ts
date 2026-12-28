import { TFunction, useTranslation } from "next-i18next"
import { useMemo } from "react"
import type {
  useCurrentRefinements,
  UseCurrentRefinementsProps
} from "react-instantsearch"
import { useFlags } from "../featureFlags"
import { formatBillId } from "../formatting"
import { sessionYears } from "../issues/session"

type Item = ReturnType<typeof useCurrentRefinements>["items"][number]
type Transform = NonNullable<UseCurrentRefinementsProps["transformItems"]>

/** The filters whose tag has a plain name in search.json (tag_labels), by
 * the field's name in the search index. */
const NAMED = new Set([
  "court",
  "currentCommittee",
  "committeeName",
  "legislationType",
  "city",
  "primarySponsor",
  "cosponsors",
  "authorDisplayName",
  "position",
  "billId",
  "month",
  "year",
  "chairNames"
])

/**
 * The search's current filters in plain words. InstantSearch names a tag
 * after the field in the search index and prints the field's raw value, so a
 * session is "Court: 194" and a hearing with a recording "HasVideo: true".
 * Here a session is "Session: 2025–2026", by its years as the issue pages
 * write it, and a yes-or-no filter is one phrase with no name before it
 * ("Has video"). A filter with no plain name keeps InstantSearch's.
 */
export const plainTags =
  (t: TFunction) =>
  (items: Item[]): Item[] =>
    items.map(item => {
      if (item.attribute === "hasVideo")
        return {
          ...item,
          label: "",
          refinements: item.refinements.map(r => ({
            ...r,
            label: t(
              String(r.value) === "true"
                ? "tag_labels.hasVideo_yes"
                : "tag_labels.hasVideo_no"
            )
          }))
        }
      // A bill's topic tag, or the category its tags are in.
      if (item.attribute.startsWith("topics."))
        return { ...item, label: t("tag_labels.topic") }
      if (!NAMED.has(item.attribute)) return item
      const label = t(`tag_labels.${item.attribute}`)
      if (item.attribute === "court")
        return {
          ...item,
          label,
          refinements: item.refinements.map(r => ({
            ...r,
            label: sessionYears(Number(r.value))
          }))
        }
      if (item.attribute === "billId")
        return {
          ...item,
          label,
          refinements: item.refinements.map(r => ({
            ...r,
            label: formatBillId(String(r.value))
          }))
        }
      return { ...item, label }
    })

/**
 * `plainTags` for a search page, after any renaming the page does itself;
 * where `livePagePolish` is off, the page's own renaming alone, as before.
 * The same function from one render to the next, as InstantSearch needs.
 */
export const useTagLabels = (before?: Transform): Transform | undefined => {
  const { t } = useTranslation("search")
  const { livePagePolish } = useFlags()
  return useMemo(() => {
    if (!livePagePolish) return before
    const plain = plainTags(t)
    return before ? (items, metadata) => plain(before(items, metadata)) : plain
  }, [before, livePagePolish, t])
}
