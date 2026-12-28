import { generalCourts } from "../../functions/src/shared"

/** A session by its years, "2025–2026": what a reader knows it by. The
 * court's number stands in where its years are not on record. */
export const sessionYears = (court: number) => {
  const years = generalCourts[court]
  return years ? `${years.FirstYear}–${years.SecondYear}` : String(court)
}
