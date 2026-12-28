import { useFlags } from "components/featureFlags"
import { generalCourts } from "functions/src/shared"
import { RefinementListItem } from "instantsearch.js/es/connectors/refinement-list/connectRefinementList"
import { useRefinements } from "../useRefinements"
import { ReactNode, useMemo } from "react"
import { useTranslation } from "next-i18next"

export const useTestimonyRefinements = (leadingFilters?: ReactNode) => {
  const { t } = useTranslation("search")
  const { livePagePolish } = useFlags()

  return useRefinements({
    leadingFilters,
    refinementProps: useMemo(
      () =>
        [
          {
            transformItems: (i: RefinementListItem[]) =>
              i.filter(i => i.label !== "private"),
            attribute: "authorDisplayName"
          },
          // Sessions named as Browse Bills and Browse Hearings name them
          // ("194th (Current)"); the bare number where that is off.
          livePagePolish
            ? {
                transformItems: (items: RefinementListItem[]) =>
                  items
                    .map(i => ({
                      ...i,
                      label:
                        generalCourts[parseInt(i.value, 10)]?.Name ?? i.label
                    }))
                    .sort((a, b) => Number(b.value) - Number(a.value)),
                attribute: "court"
              }
            : { attribute: "court" },
          { attribute: "position" },
          { attribute: "billId" },
          { attribute: "authorRole", searchable: false, hidden: true }
        ].map(props => ({
          limit: 500,
          searchable: true,
          searchablePlaceholder: t(`refinements.testimony.${props.attribute}`),
          ...props
        })),
      [livePagePolish, t]
    )
  })
}
