import { conferenceName } from "../../functions/src/shared"
import { isShown } from "../conference/types"
import { listConferences } from "../db/conferences"
import { flags } from "../featureFlags"
import type { IssueConference } from "./types"

/** The conference on any of a thread's bills. A conference names the two
 * bills it reconciles; the session's conferences are few, so they are read
 * in one go. One that can't be read leaves the page without it. */
export async function conferenceOn(
  court: number,
  ids: string[]
): Promise<IssueConference | null> {
  if (!flags().conferences) return null
  const all = await listConferences(court).catch(() => [])
  const found = all.find(
    c =>
      isShown(c) &&
      (ids.includes(c.senateBillId ?? "") || ids.includes(c.houseBillId ?? ""))
  )
  return found
    ? {
        court: found.court,
        id: found.id,
        name: conferenceName(found),
        status: found.status
      }
    : null
}
