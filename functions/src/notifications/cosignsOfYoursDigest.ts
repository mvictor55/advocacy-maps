import { CosignsOfYoursDigest } from "./emailTypes"
import { TestimonySubmissionNotificationFields } from "./types"

type Notice = TestimonySubmissionNotificationFields["notification"]

/** The most names shown for one bill. */
const NAMES = 3

/** "Ana, Ben and Cy", or "Ana, Ben, Cy" where more follow. */
const listed = (names: string[], more: boolean) =>
  more || names.length < 2
    ? names.join(", ")
    : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`

/** The new cosigns of a reader's own testimony, a bill at a time, the bill
 * with the most first. */
export function digestCosignsOfYours(
  notices: Notice[]
): CosignsOfYoursDigest[] {
  const byBill = new Map<string, Notice[]>()
  for (const notice of [...notices].sort(
    (a, b) => b.timestamp.toMillis() - a.timestamp.toMillis()
  )) {
    const key = `${notice.court}-${notice.billId}`
    byBill.set(key, [...(byBill.get(key) ?? []), notice])
  }
  return [...byBill.values()]
    .map(of => ({
      billId: of[0].billId,
      billCourt: of[0].court,
      billName: of[0].header,
      count: of.length,
      names: listed(
        of.slice(0, NAMES).map(notice => notice.subheader),
        of.length > NAMES
      ),
      more: Math.max(0, of.length - NAMES)
    }))
    .sort((a, b) => b.count - a.count)
}
