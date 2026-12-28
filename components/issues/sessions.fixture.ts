import type { GeneralCourt } from "../../functions/src/shared"

/**
 * The sessions MAPLE knows of (functions/src/shared/constants.ts), set for a
 * test: with the session after the 194th added, as it will be, or without
 * it, as it was when the issue pages were written. The rest of the constants
 * are the real ones. A test that depends on which sessions there are names
 * them, so it reads the same before and after the next one is added:
 *
 *   jest.mock("../../functions/src/shared/constants", () =>
 *     require("./sessions.fixture").sessions({ next: true })
 *   )
 */
export const sessions = ({ next }: { next: boolean }) => {
  const actual = jest.requireActual("../../functions/src/shared/constants")
  const known = actual.generalCourts as Record<number, GeneralCourt | undefined>
  const generalCourts: Record<number, GeneralCourt | undefined> =
    Object.fromEntries(
      Object.entries(known).filter(([number]) => Number(number) <= 194)
    )
  if (next)
    generalCourts[195] = {
      Name: "195th (Current)",
      Number: 195,
      FirstYear: 2027,
      SecondYear: 2028
    }
  const supportedGeneralCourts = Object.keys(generalCourts)
    .map(Number)
    .sort((a, b) => b - a)
  const currentGeneralCourt = supportedGeneralCourts[0]
  return {
    ...actual,
    generalCourts,
    supportedGeneralCourts,
    currentGeneralCourt,
    isCurrentCourt: (court: number) => court === currentGeneralCourt
  }
}
