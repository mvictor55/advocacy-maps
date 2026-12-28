import { DateTime } from "luxon"
import { TFunction, useTranslation } from "next-i18next"
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react"
import {
  useInstantSearch,
  useRefinementList,
  type useCurrentRefinements,
  type UseCurrentRefinementsProps
} from "react-instantsearch"
import { useFlags } from "components/featureFlags"
import {
  IssueValue,
  NO_ISSUE,
  OTHER_PART,
  readIssueValue,
  subIssueOf,
  supportedGeneralCourts
} from "functions/src/shared"
import { timeZone } from "../../db/events"
import { plainName } from "../../issues/hearingNames"
import { usePartName } from "../../issues/usePartName"
import type { Parts } from "./issueIndex"

/**
 * The bill search's filter by issue (the issueFilter flag): by topic, by
 * issue, or by a part of an issue. It covers the sessions whose bills have
 * been placed among the issues, which the search index says
 * (readPlacedSessions); the rest keep the older Topics filter.
 */

/** The field of the search index the filter is on (functions/src/bills). */
export const ISSUES_FIELD = "issues"

/** More than there are issues and hearings in several sessions together: past
 * its limit the index leaves out the values with the fewest bills. */
const LIMIT = 2000

type IssueFilterState = {
  /** The sessions the filter covers. None where the flag is off, or the index
   * has no places yet: nothing then asks it for them, as it refuses a search
   * that names a field it does not have. */
  placed: number[]
  /** The names of the hearings; null until they are read, or where they can't
   * be. */
  parts: Parts | null
}

const Context = createContext<IssueFilterState>({ placed: [], parts: null })
export const useIssueFilter = () => useContext(Context)

/** Finds out what the filter covers before the search is drawn, so that the
 * first search already has an issue named in the address. With the flag off
 * it draws the search at once and asks nothing. */
export const IssueFilterProvider = ({
  waiting,
  children
}: {
  /** Shown meanwhile. */
  waiting: ReactNode
  children: ReactNode
}) => {
  const { issueFilter } = useFlags()
  const [placed, setPlaced] = useState<number[] | null>(null)
  const [parts, setParts] = useState<Parts | null>(null)

  useEffect(() => {
    if (!issueFilter) return
    let current = true
    const read = async () => {
      // Loaded here, so that a page without the filter does not carry it.
      const { readParts, readPlacedSessions } = await import("./issueIndex")
      const placed = await readPlacedSessions()
      if (!current) return
      setPlaced(placed)
      if (placed.length === 0) return
      const parts = await readParts(placed)
      if (current) setParts(parts)
    }
    // Without the sessions the search goes on as it was, and without the
    // hearings' names under those it has.
    read().catch(() => current && setPlaced(placed => placed ?? []))
    return () => {
      current = false
    }
  }, [issueFilter])

  const state = useMemo(
    () => (issueFilter && placed ? { placed, parts } : { placed: [], parts }),
    [issueFilter, placed, parts]
  )
  if (issueFilter && !placed) return <>{waiting}</>
  return <Context.Provider value={state}>{children}</Context.Provider>
}

/**
 * Which of the two filters go with the sessions chosen: Issues for those that
 * have been placed, Topics for those that have not, and both where there are
 * some of each, so that no bill is out of reach. No session chosen is all of
 * them.
 */
export function filtersFor(placed: number[], chosen: number[]) {
  const asked = chosen.length > 0 ? chosen : supportedGeneralCourts
  const covered = asked.filter(court => placed.includes(court))
  return {
    /** The sessions the Issues filter covers; it is not shown for none. */
    covered,
    topics: covered.length < asked.length
  }
}

export const useFiltersShown = () => {
  const { placed } = useIssueFilter()
  const { indexUiState } = useInstantSearch()
  return filtersFor(
    placed,
    (indexUiState.refinementList?.court ?? []).map(Number)
  )
}

/** The values found, and a way to choose others in one step. */
export const useIssueValues = () => {
  const { items } = useRefinementList({ attribute: ISSUES_FIELD, limit: LIMIT })
  const { indexUiState, setIndexUiState } = useInstantSearch()
  const chosen = indexUiState.refinementList?.[ISSUES_FIELD]
  const choose = useCallback(
    (values: string[]) =>
      setIndexUiState(({ page, ...state }) => ({
        ...state,
        refinementList: { ...state.refinementList, [ISSUES_FIELD]: values }
      })),
    [setIndexUiState]
  )
  return { items, chosen: chosen ?? NONE, choose }
}
const NONE: string[] = []

const IssuesUndrawn = () => {
  const { covered } = useFiltersShown()
  const { chosen, choose } = useIssueValues()
  // With only sessions left that have not been placed, an issue chosen before
  // would find nothing, and the filter to change it by is gone.
  const stranded = covered.length === 0 && chosen.length > 0
  useEffect(() => {
    if (stranded) choose([])
  }, [stranded, choose])
  return null
}

/** The filter, not drawn: it reads the address where the panel is closed, as
 * it is on a phone until asked for. */
export const IssuesFromAddress = () =>
  useIssueFilter().placed.length > 0 ? <IssuesUndrawn /> : null

/** Names a topic, an issue or a part of one for a reader. A sub-issue has its
 * own name, and a hearing the one the issue pages give it. */
export const useIssueNames = () => {
  const { t, i18n } = useTranslation(["search", "issues", "homepage"])
  const { parts } = useIssueFilter()
  const partName = usePartName()
  const language = i18n?.language
  return useCallback(
    ({ topic, issue, part }: IssueValue): string => {
      if (issue === undefined) return t(`topics.${topic}`, { ns: "homepage" })
      if (part === undefined)
        return t(`catalog.issues.${issue}`, { ns: "issues" })
      if (part === OTHER_PART) return partName(issue, part)
      const held = parts?.get(issue)?.get(part)
      if (!held) {
        const subIssue = subIssueOf(part)
        return (
          (subIssue?.issue === issue ? subIssue.name : plainName(part)) ??
          t("issue_filter.part_number", { number: part })
        )
      }
      const { name, startsAt, shared } = held
      const date = DateTime.fromMillis(startsAt, { zone: timeZone })
        .setLocale(language)
        .toLocaleString(DateTime.DATE_MED)
      if (!name) return t("hearing.untitled", { ns: "issues", date })
      return shared ? t("issue_filter.part_dated", { name, date }) : name
    },
    [t, parts, partName, language]
  )
}

type Item = ReturnType<typeof useCurrentRefinements>["items"][number]
type Transform = NonNullable<UseCurrentRefinementsProps["transformItems"]>

/** The chosen values in the row of current filters, a group for each level in
 * plain words: "Issue: Housing", "Part: Zoning and Chapter 40B". */
export const issueTags =
  (t: TFunction, nameOf: ReturnType<typeof useIssueNames>) =>
  (items: Item[]): Item[] =>
    items.flatMap(item => {
      if (item.attribute !== ISSUES_FIELD) return [item]
      const groups = { topic: [], issue: [], part: [], none: [] } as Record<
        "topic" | "issue" | "part" | "none",
        Item["refinements"]
      >
      for (const tag of item.refinements) {
        const value = String(tag.value)
        const names = readIssueValue(value)
        if (value === NO_ISSUE)
          groups.none.push({ ...tag, label: t("issue_filter.none") })
        // One that names no issue of ours any more: as InstantSearch has it.
        else if (!names) groups.issue.push(tag)
        else
          groups[
            names.part !== undefined ? "part" : names.issue ? "issue" : "topic"
          ].push({ ...tag, label: nameOf(names) })
      }
      return (["topic", "issue", "part", "none"] as const)
        .filter(level => groups[level].length > 0)
        .map(level => ({
          ...item,
          // "No issue yet" is one phrase, with no name before it.
          label: level === "none" ? "" : t(`tag_labels.${level}`),
          refinements: groups[level]
        }))
    })

/** `issueTags` for the bill search, after any renaming the page does itself;
 * that renaming alone where there is no filter by issue. The same function
 * from one render to the next, as InstantSearch needs. */
export const useIssueTags = (before: Transform): Transform => {
  const { t } = useTranslation("search")
  const { placed } = useIssueFilter()
  const nameOf = useIssueNames()
  return useMemo(() => {
    if (placed.length === 0) return before
    const tags = issueTags(t, nameOf)
    return (items, metadata) => tags(before(items, metadata))
  }, [before, placed, t, nameOf])
}
