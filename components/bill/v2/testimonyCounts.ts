import { Position, Testimony } from "components/db"
import { isCosign } from "components/testimony/cosign/helpers"
import type { StanceCounts } from "./StanceBar"

export type Tally = StanceCounts & { total: number }

/** What people have said on a bill: their own testimony, and the names put to
 * someone else's. The two are told apart wherever they are counted. */
export type BillCounts = { testimony: Tally; cosigns: Tally }

const tally = (items: { position: Position }[]): Tally => {
  const at = (position: Position) =>
    items.filter(t => t.position === position).length
  return {
    total: items.length,
    endorse: at("endorse"),
    neutral: at("neutral"),
    oppose: at("oppose")
  }
}

/** The bill page's counts, from the testimony it has loaded, so that none of
 * them can disagree with the list. */
export const countTestimony = (items: Testimony[]): BillCounts => ({
  testimony: tally(items.filter(t => !isCosign(t))),
  cosigns: tally(items.filter(isCosign))
})

type Translate = (key: string, options?: Record<string, unknown>) => string

/** "3 testimonies, 7 cosigns", or "3 testimonies" where nobody cosigned. */
export const tallyWords = (
  t: Translate,
  { testimony, cosigns }: { testimony: number; cosigns: number }
) =>
  cosigns > 0
    ? t("billPage:stance.countWithCosigns", {
        testimony: t("billPage:stance.count", { count: testimony }),
        cosigns: t("common:bill.cosign_count", { count: cosigns })
      })
    : t("billPage:stance.count", { count: testimony })
