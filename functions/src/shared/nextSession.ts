import { generalCourts } from "./constants"

/** The day the session after a court's begins, "2027-01-06", which is when its
 * own is over: the first Wednesday of January after its second year
 * (Constitution of the Commonwealth, Amendments, Article X). */
export function nextSessionDay(court: number): string | null {
  const years = generalCourts[court]
  if (!years) return null
  const year = years.SecondYear + 1
  const newYear = new Date(Date.UTC(year, 0, 1)).getUTCDay()
  return `${year}-01-0${1 + ((3 - newYear + 7) % 7)}`
}
