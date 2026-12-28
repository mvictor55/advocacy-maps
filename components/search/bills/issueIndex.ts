import {
  issueHolds,
  IssueKey,
  ISSUES,
  TOP_VALUES,
  goesBySubIssues
} from "functions/src/shared"
import { hearingLabel, PAGE, query } from "../../getStarted/hearings"
import { namesOfHearing } from "../../issues/hearingNames"

/** What the bill search's issue filter reads from the search index beside the
 * search itself: which sessions it covers, and the names of their hearings. */

/**
 * The sessions whose bills have been placed among the issues, the newest
 * first: those the index has places for (functions/src/shared/issuePlaces.ts).
 * No session is named here, so one is covered from the day its bills are
 * placed. None where the index was built before it held places and refuses
 * the question, or can't be reached: the search is then as it was without
 * the issues.
 */
export async function readPlacedSessions(): Promise<number[]> {
  try {
    const [result] = await query([
      {
        collection: "bills",
        q: "*",
        filter_by: `issues:=[${TOP_VALUES.join(",")}]`,
        facet_by: "court",
        max_facet_values: 100,
        per_page: 0
      }
    ])
    const courts = result.facet_counts?.find(f => f.field_name === "court")
    return (courts?.counts ?? [])
      .map(({ value }) => Number(value))
      .sort((a, b) => b - a)
  } catch {
    return []
  }
}

/** A hearing as a part of an issue: how to name it. */
export type Part = {
  /** Null where neither MAPLE nor the committee gave it one. */
  name: string | null
  /** In milliseconds. */
  startsAt: number
  /** Whether another part of the issue has the same name, so that the date
   * is needed to tell the two apart. */
  shared: boolean
}

/** The parts of each issue that are hearings, by the hearing's number. */
export type Parts = Map<IssueKey, Map<number, Part>>

type HearingRecord = {
  eventId: number
  court: number
  startsAt: number
  committeeCode?: string
  description?: string
  agendaTopics?: string[]
}

export function partsOf(hearings: HearingRecord[]): Parts {
  const named = hearings.map(h => ({
    id: h.eventId,
    court: h.court,
    startsAt: h.startsAt,
    committeeCode: h.committeeCode ?? null,
    name: namesOfHearing({
      id: h.eventId,
      label: hearingLabel(h.agendaTopics ?? [], h.description)
    }).name
  }))
  return new Map(
    ISSUES.map(issue => {
      // Where the issue goes by sub-issues, its parts are those, and a hearing
      // can have the number of one.
      const held = named.filter(
        h => issueHolds(issue, h) && !goesBySubIssues(h.court, issue.key)
      )
      const times = new Map<string, number>()
      const key = (name: string) => name.toLowerCase()
      for (const { name } of held)
        if (name) times.set(key(name), (times.get(key(name)) ?? 0) + 1)
      return [
        issue.key,
        new Map(
          held.map(({ id, name, startsAt }) => [
            id,
            {
              name,
              startsAt,
              shared: name !== null && times.get(key(name))! > 1
            }
          ])
        )
      ]
    })
  )
}

/** The hearings of the sessions where some issue's parts are hearings. The
 * sub-issues have their names in their own list (subIssues.ts). */
export async function readParts(courts: number[]): Promise<Parts> {
  const byHearing = courts.filter(court =>
    ISSUES.some(issue => !goesBySubIssues(court, issue.key))
  )
  if (byHearing.length === 0) return partsOf([])
  const search = (page: number) => ({
    collection: "hearings",
    q: "*",
    filter_by: `court:=[${byHearing.join(",")}]`,
    sort_by: "startsAt:asc",
    per_page: PAGE,
    page,
    include_fields:
      "eventId,court,startsAt,committeeCode,description,agendaTopics"
  })
  const [first] = await query<HearingRecord>([search(1)])
  const more = Math.ceil(first.found / PAGE) - 1
  const rest =
    more > 0
      ? await query<HearingRecord>(
          Array.from({ length: more }, (_, i) => search(i + 2))
        )
      : []
  return partsOf(
    [first, ...rest].flatMap(({ hits }) => (hits ?? []).map(h => h.document))
  )
}
