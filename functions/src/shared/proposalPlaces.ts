import type { Versions } from "./proposals"
import { PERSON } from "./sortedBills"
import { kindOfBill, Place, placesOfAll, ToPlace } from "./subIssues"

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

/** A bill at hand, by its number. */
export type BillOf = (id: string) => ToPlace | undefined

const asked = (billOf: BillOf, id: string) => ({
  title: "",
  ...billOf(id),
  id
})

/** The kind of a proposal that has no sub-issue, by its own bills (kindOfBill).
 * A new draft nobody has sorted is about one person where a bill before it is. */
export async function kindOfProposal(
  court: number,
  { own, earlier }: { own: readonly string[]; earlier: readonly string[] },
  billOf: BillOf
) {
  for (const id of own) {
    const kind = await kindOfBill(court, asked(billOf, id))
    if (kind) return kind
  }
  const sorted = await placesOfAll(
    court,
    [...own, ...earlier].map(id => asked(billOf, id))
  )
  if (sorted.length === 0)
    for (const id of earlier)
      if ((await kindOfBill(court, asked(billOf, id))) === PERSON) return PERSON
  return null
}

/**
 * The sub-issues of the proposal a bill is in: those of all its bills, since
 * they have the same text, and every one of what it replaced or had attached,
 * since it carries those on. None for a proposal of a kind without them.
 */
export async function placesInProposal(
  court: number,
  versions: Versions,
  id: string,
  billOf: BillOf
): Promise<Place[]> {
  for (const own of versions.numbersOf(id))
    if (await kindOfBill(court, asked(billOf, own))) return []
  return placesOfAll(
    court,
    withEarlier(versions, id).map(id => asked(billOf, id))
  )
}
