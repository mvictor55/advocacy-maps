import { groupBy } from "lodash"
import { Array, Optional, Record, String } from "runtypes"
import { db } from "../firebase"
import { currentGeneralCourt } from "../shared"
import { Testimony } from "../testimony/types"
import BillProcessor from "./BillProcessor"

export type PartialTestimony = Pick<
  Testimony,
  "court" | "billId" | "position" | "cosignOfId"
>

const byPosition = (inputs: PartialTestimony[]) => {
  const at = (position: Testimony["position"]) =>
    inputs.filter(i => i.position === position).length
  return {
    total: inputs.length,
    endorse: at("endorse"),
    neutral: at("neutral"),
    oppose: at("oppose")
  }
}

/** A bill's counts, from everything published on it: its testimony, and
 * apart from that its cosigns. A bill with no cosigns gets no counts of
 * them, unless it `hadCosigns` that are now gone. */
export function countsOf(inputs: PartialTestimony[], hadCosigns = false) {
  const testimony = byPosition(inputs.filter(i => !i.cosignOfId))
  const cosigns = byPosition(inputs.filter(i => i.cosignOfId))
  return {
    testimonyCount: testimony.total,
    endorseCount: testimony.endorse,
    neutralCount: testimony.neutral,
    opposeCount: testimony.oppose,
    ...((cosigns.total > 0 || hadCosigns) && {
      cosignCount: cosigns.total,
      cosignEndorseCount: cosigns.endorse,
      cosignNeutralCount: cosigns.neutral,
      cosignOpposeCount: cosigns.oppose
    })
  }
}

const Args = Record({ billIds: Optional(Array(String)) })

/**
 * Computes correct testimony counts for each bill
 */
class BackfillTestimonyCounts extends BillProcessor {
  private args

  constructor(args: any) {
    super()
    this.args = Args.check(args)
  }

  async process() {
    const testimony = await db
      .collectionGroup("publishedTestimony")
      .where("court", "==", currentGeneralCourt)
      .where("ballotQuestionId", "==", null)
      .where("conferenceId", "==", null)
      .select("court", "billId", "position", "cosignOfId")
      .get()
      .then(t => t.docs.map(d => d.data() as PartialTestimony))
    const testimonyByBillId: Map<string, PartialTestimony[]> = new Map(
      Object.entries(groupBy(testimony, "billId"))
    )
    const billIds = this.args.billIds ?? this.billIds
    const hadCosigns = new Set(
      this.bills.filter(b => b.cosignCount !== undefined).map(b => b.id)
    )
    const updates = new Map(
      billIds.map(id => [
        id,
        countsOf(testimonyByBillId.get(id) ?? [], hadCosigns.has(id))
      ])
    )

    await this.writeBills(updates)
  }

  override get billFields() {
    return [
      "id",
      "testimonyCount",
      "endorseCount",
      "opposeCount",
      "neutralCount",
      "cosignCount"
    ]
  }
}

export const backfillTestimonyCounts = BillProcessor.pubsub(
  BackfillTestimonyCounts,
  "backfillTestimonyCounts"
)
