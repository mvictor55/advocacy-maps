import { generalCourts } from "functions/src/shared"
import { RefinementListItem } from "instantsearch.js/es/connectors/refinement-list/connectRefinementList"
import { useMemo } from "react"
import { useMultiselectHierarchicalMenu } from "../HierarchicalMenuWidget"
import { useRefinements } from "../useRefinements"
import { useTranslation } from "next-i18next"
import { SubjectFilters } from "./IssueFilter"
import { useIssueFilter } from "./IssueFilterContext"

// for legacy code purposes, things like:
//
//   `legislative session` and `session`
//
// are used by variables that are named things like:
//
//   `general court` and `court`
//
// see example below:
//
//   attribute: "court",
//   searchablePlaceholder: "Legislative Session",

/** The Topics filter: a bill's topic tags, by category and then by tag. */
const TOPICS = { attributes: ["topics.lvl0", "topics.lvl1"] }

/** Whether the Issues filter takes over from the Topics filter: where the
 * issueFilter flag is on and the index has bills placed among the issues.
 * Topics is then shown only for the sessions Issues does not cover
 * (SubjectFilters). */
const useTopicFilterRetired = () => useIssueFilter().placed.length > 0

const TopicsUndrawn = () => {
  useMultiselectHierarchicalMenu(TOPICS)
  return null
}

/**
 * Where the Topics filter can be left out: the same filter, not drawn, so that a
 * link with a topic already chosen in its address still shows the bills on
 * that topic (an older shared link, a bill's topic tag, a legislator's bills
 * by topic). The topic stays in the row of current filters, where it can be
 * taken off. Drawn or not, it sits outside the filter panel, so it is read at
 * phone width too, where the panel is closed until asked for.
 */
export const TopicsFromAddress = () =>
  useTopicFilterRetired() ? <TopicsUndrawn /> : null

export const useBillRefinements = () => {
  const { t } = useTranslation("search")
  const topicsRetired = useTopicFilterRetired()

  return useRefinements({
    hierarchicalMenuProps: topicsRetired ? undefined : TOPICS,
    leadingFilters: topicsRetired && <SubjectFilters topics={TOPICS} />,
    refinementProps: useMemo(
      () =>
        [
          {
            transformItems: (items: RefinementListItem[]) =>
              items
                .map(i => ({
                  ...i,
                  label: generalCourts[parseInt(i.value, 10)]?.Name ?? i.label
                }))
                .sort((a, b) => Number(b.value) - Number(a.value)),

            attribute: "court"
          },
          { attribute: "currentCommittee" },
          /** Bills outrank procedural documents by default (see
           * billsRelevanceSort in ../searchParams.ts, and #95). This is how a
           * searcher who actually wants an Extension Order gets back to it —
           * refining to the type lifts the whole demoted class. */
          { attribute: "legislationType" },
          { attribute: "city" },
          { attribute: "primarySponsor" },
          { attribute: "cosponsors" }
        ].map(props => ({
          limit: 500,
          searchable: true,
          searchablePlaceholder: t(`refinements.bill.${props.attribute}`),
          ...props
        })),
      [t]
    )
  })
}
