import { listCourtHearings } from "components/issues/catalog"
import type { HeardAt } from "./billsByIssue"

/** Every hearing of a session with the bills on its agenda, from the search
 * index, as the issue pages read them. Kept apart from the grouping so that
 * can be tested without the search index. */
export const loadHearingsHeard = (court: number): Promise<HeardAt[]> =>
  listCourtHearings(court)
