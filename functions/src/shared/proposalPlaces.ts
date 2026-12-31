import type { Versions } from "./proposals"
import { coversMany, Place, placesOfAll } from "./subIssues"

/** Every bill of the proposal a bill is in, and of the versions before it,
 * which it replaced or which were attached to it. */
export const withEarlier = (
  { earlierOf, leadOf, numbersOf }: Versions,
  id: string
): string[] =>
  Array.from(
    new Set([
      ...numbersOf(id),
      ...earlierOf(leadOf(id)).flatMap(lead => numbersOf(lead))
    ])
  )

/**
 * The sub-issues of the proposal a bill is in: those of all its bills, since
 * they have the same text, and every one of what it replaced or had attached,
 * since it carries those on. None for a bill that covers many subjects.
 */
export async function placesInProposal(
  court: number,
  versions: Versions,
  id: string,
  titleOf: (id: string) => string
): Promise<Place[]> {
  for (const own of versions.numbersOf(id))
    if (await coversMany(court, own)) return []
  return placesOfAll(
    court,
    withEarlier(versions, id).map(id => ({ id, title: titleOf(id) }))
  )
}
