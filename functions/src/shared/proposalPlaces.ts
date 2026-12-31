import type { Versions } from "./proposals"
import { aboutOnePerson, coversMany, Place, placesOfAll } from "./subIssues"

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

/** Whether the proposal a bill is in is about one named person: any of its
 * bills is on that list or, for a new draft nobody has sorted, any before it. */
export async function proposalOnOnePerson(
  court: number,
  versions: Versions,
  id: string
) {
  for (const own of withEarlier(versions, id))
    if (await aboutOnePerson(court, own)) return true
  return false
}

/**
 * The sub-issues of the proposal a bill is in: those of all its bills, since
 * they have the same text, and every one of what it replaced or had attached,
 * since it carries those on. None for a bill that covers many subjects, or is
 * about one person.
 */
export async function placesInProposal(
  court: number,
  versions: Versions,
  id: string,
  titleOf: (id: string) => string
): Promise<Place[]> {
  for (const own of versions.numbersOf(id))
    if ((await coversMany(court, own)) || (await aboutOnePerson(court, own)))
      return []
  return placesOfAll(
    court,
    withEarlier(versions, id).map(id => ({ id, title: titleOf(id) }))
  )
}
