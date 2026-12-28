import { CosignedEditDigest } from "./emailTypes"
import { CosignedEditNotificationFields } from "./types"

type Notice = CosignedEditNotificationFields["notification"]

/** The most testimony shown at once. */
const SHOWN = 6

const SAYS: Record<string, { was: string; now: string }> = {
  endorse: { was: "supported the bill", now: "supports the bill" },
  oppose: { was: "opposed the bill", now: "opposes the bill" },
  neutral: {
    was: "took no side on the bill",
    now: "takes no side on the bill"
  }
}
const says = (position: string) => SAYS[position] ?? SAYS.neutral

/** The testimony a reader cosigned that its author has edited, each once
 * however often it was edited, the latest first. */
export function digestCosignedEdits(notices: Notice[]): {
  cosignedEdits: CosignedEditDigest[]
  numMoreCosignedEdits: number
} {
  const latest = new Map<string, Notice>()
  for (const notice of notices) {
    const known = latest.get(notice.testimonyId)
    if (!known || known.version < notice.version)
      latest.set(notice.testimonyId, notice)
  }
  const edits = [...latest.values()]
    .sort((a, b) => b.timestamp.toMillis() - a.timestamp.toMillis())
    .map((notice): CosignedEditDigest => {
      const sameSide = notice.position === notice.signedPosition
      return {
        testimonyId: notice.testimonyId,
        authorName: notice.subheader,
        billId: notice.billId,
        billCourt: notice.court,
        billName: notice.header,
        signedVersion: notice.signedVersion,
        kept: notice.carriesOver,
        changed: !notice.carriesOver && !sameSide,
        returned: !notice.carriesOver && sameSide,
        was: says(notice.signedPosition).was,
        now: says(notice.position).now
      }
    })
  return {
    cosignedEdits: edits.slice(0, SHOWN),
    numMoreCosignedEdits: Math.max(0, edits.length - SHOWN)
  }
}
