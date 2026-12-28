import { conferenceCountFields } from "../conferences/types"
import {
  billCountFields,
  cosignCountFields,
  countsByPositions,
  Testimony
} from "./types"

type Counted = Pick<Testimony, "position">

/** The fields a set of counts is kept in: the total, and one per position. */
type CountNames<F extends string> = {
  fields: readonly F[]
  total: F
  positions: Partial<Record<Testimony["position"], F>>
}

/** A bill's or a ballot question's testimony. */
export const billCounts: CountNames<(typeof billCountFields)[number]> = {
  fields: billCountFields,
  total: "testimonyCount",
  positions: {
    endorse: countsByPositions.endorse,
    neutral: countsByPositions.neutral,
    oppose: countsByPositions.oppose
  }
}

/** The cosigns of testimony on a bill. */
export const cosignCounts: CountNames<(typeof cosignCountFields)[number]> = {
  fields: cosignCountFields,
  total: "cosignCount",
  positions: {
    endorse: "cosignEndorseCount",
    neutral: "cosignNeutralCount",
    oppose: "cosignOpposeCount"
  }
}

/** What people filed on a committee of conference, cosigns and all. */
export const conferenceCounts: CountNames<
  (typeof conferenceCountFields)[number]
> = {
  fields: conferenceCountFields,
  total: "testimonyCount",
  positions: {
    passNothing: countsByPositions.passNothing,
    passSomething: countsByPositions.passSomething,
    passSenateVersion: countsByPositions.passSenateVersion,
    passHouseVersion: countsByPositions.passHouseVersion
  }
}

/** Updates the given count fields based on changes to the user's testimony.
 * Missing counts start at zero. Throws on a position these counts have no
 * field for: draft validation keeps those out, so one here is a broken
 * invariant. */
export function updateTestimonyCounts<F extends string>(
  { fields, total, positions }: CountNames<F>,
  counts: Partial<Record<F, number>>,
  currentPublication?: Counted,
  newPublication?: Counted
): Record<F, number> {
  const update = Object.fromEntries(
    fields.map(field => [field, counts[field] ?? 0])
  ) as Record<F, number>
  const adjust = (position: Testimony["position"], delta: number) => {
    const field = positions[position]
    if (!field)
      throw new Error(`No count field for position ${position} on this target`)
    for (const f of [field, total]) update[f] = Math.max(update[f] + delta, 0)
  }
  if (currentPublication) adjust(currentPublication.position, -1)
  if (newPublication) adjust(newPublication.position, 1)
  return update
}
