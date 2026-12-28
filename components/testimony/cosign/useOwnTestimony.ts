import { useAsync } from "react-async-hook"
import { useAuth } from "components/auth"
import type { Testimony } from "components/db"
import { getBillTestimony } from "components/db/testimony/resolveTestimony"

const load = async (uid?: string, court?: number, billId?: string) =>
  uid && court && billId
    ? (await getBillTestimony(uid, court, billId)).publication ?? null
    : null

/**
 * The signed-in reader's own testimony, or cosign, on the bill some testimony
 * is on. For a page that is not the bill's own, where the testimony form's
 * state has it. Undefined until it is read, and null where there is none.
 * Testimony on a ballot question or to a conference committee is not looked
 * up.
 */
export function useOwnTestimony({
  court,
  billId,
  ballotQuestionId,
  conferenceId
}: Pick<Testimony, "court" | "billId" | "ballotQuestionId" | "conferenceId">) {
  const uid = useAuth().user?.uid
  const onBill = !ballotQuestionId && !conferenceId
  const { result, error, execute } = useAsync(load, [
    onBill ? uid : undefined,
    court,
    billId
  ])
  return {
    own: error ? null : result,
    reload: () => {
      if (onBill) void execute(uid, court, billId).catch(() => undefined)
    }
  }
}
