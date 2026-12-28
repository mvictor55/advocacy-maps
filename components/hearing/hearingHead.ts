import { DateTime } from "luxon"
import type { TFunction } from "next-i18next"
import type { HeadMeta } from "../PageHead"
import type { HearingData } from "./hearing"

/**
 * The hearing page's title, in the browser's tab and wherever its link is
 * pasted: the committee and the day, in place of the bare word "Hearing".
 * The day is the State House's, whatever the reader's time zone. Nothing of
 * its own where the record has neither.
 *
 * `t` is the page head's, which reads common.json.
 */
export const hearingHead = (
  hearing: Pick<HearingData, "committeeName" | "hearingDate">,
  t: TFunction
): HeadMeta => {
  const committee = hearing.committeeName?.trim() || null
  const day = hearing.hearingDate
    ? DateTime.fromISO(hearing.hearingDate, { zone: "America/New_York" })
    : null
  const date = day?.isValid
    ? day.setLocale("en-US").toLocaleString(DateTime.DATE_FULL)
    : null

  if (committee && date)
    return { title: t("head.hearing_title", { committee, date }) }
  if (committee)
    return { title: t("head.hearing_title_no_date", { committee }) }
  if (date) return { title: t("head.hearing_title_no_committee", { date }) }
  return {}
}
