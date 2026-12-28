import type { Need, NeedsConfig } from "./types"

/** The needs, most often named first. The sort is stable, so needs named
 * equally often keep the order they are written in. */
export const rankNeeds = (needs: NeedsConfig) =>
  [...needs.needs].sort((a, b) => b.namedBy.length - a.namedBy.length)

/** Where the assessments that name a need are from, in the order the
 * assessments are written. */
export const placesNaming = (needs: NeedsConfig, need: Need) =>
  needs.assessments.filter(a => need.namedBy.includes(a.id)).map(a => a.place)

/** The need whose bills are a sub-issue's. */
export const needOf = (needs: NeedsConfig | null, subIssueId: string) =>
  needs?.needs.find(n => n.subIssueId === subIssueId)
