import type { Branch } from "./lists"

const SITE = "https://malegislature.gov"

type Address = { court: number; bill: string; branch: Branch; number: string }

/** An amendment in the Legislature's data feed. */
export const feedUrl = ({ court, bill, branch, number }: Address) =>
  `${SITE}/api/GeneralCourts/${court}/Documents/${bill}/Branches/${branch}/Amendments/${number}/`

/** Its page on the Legislature's website: the whole text, as readPage reads
 * it. It has those withdrawn in the Senate, which the feed leaves blank. */
export const officialUrl = ({ court, bill, branch, number }: Address) =>
  `${SITE}/Bills/GetAmendmentContent/${court}/${bill}/${number}/${branch}/Content`

/** A document's own page there, such as the Governor's message. */
export const documentUrl = (court: number, number: string) =>
  `${SITE}/Bills/${court}/${number}`

/** A bill in the feed, with its list of amendments; and its history. */
export const billUrl = (court: number, bill: string) =>
  `${SITE}/api/GeneralCourts/${court}/Documents/${bill}`
export const historyUrl = (court: number, bill: string) =>
  `${billUrl(court, bill)}/DocumentHistoryActions`
