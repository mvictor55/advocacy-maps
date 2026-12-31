import { ThreadBill } from "./lineage"
import { readVersions } from "./proposals"

/**
 * The bills among some that were set aside while another bill of their
 * proposal goes on, by id, each with the bill that has the proposal now: for
 * wherever a bill is shown or told of by itself. "Sent to study" is true of
 * H.3121 and is not the end of what it proposes, which is alive as S.1999.
 *
 * `bills` holds them with the rest of their proposals and what those lead to
 * (followVersions).
 */
export function aliveAs(
  ids: Iterable<string>,
  bills: Map<string, ThreadBill>
): Map<string, string> {
  const versions = readVersions(bills)
  return new Map(
    [...ids].flatMap(id => {
      if (!bills.has(id) || !versions.statusOf(id).end) return []
      const alive = versions.goesOnAs(id)
      return alive === id ? [] : [[id, alive] as const]
    })
  )
}
