import { readAction } from "./outcome"

/**
 * How the Legislature sets a bill aside, read from the last thing done to it.
 * It does so to one bill at a time: a House bill can be sent to study while the
 * Senate bill with the same text goes on (proposals/versions.ts).
 */

/** How a bill was set aside: sent to study, recommended against by a
 * committee, or placed on file. */
export const SET_ASIDE = ["study", "adverse", "onFile"] as const
export type SetAside = (typeof SET_ASIDE)[number]

/** A bill placed on file is done for the session, as its own page says. */
const ON_FILE = /^placed on file/i

/** "Sections 45 to 72, inclusive, accompanied a study order": the rest of the
 * bill did not. */
const IN_PART = /^sections? \d/i

/** How one action sets a bill aside, or null where it does not. */
export const setAsideBy = (
  action: string | null | undefined
): SetAside | null => {
  const text = (action ?? "").trim()
  if (IN_PART.test(text)) return null
  const { outcome } = readAction(text)
  if (outcome === "study" || outcome === "adverse") return outcome
  return ON_FILE.test(text) ? "onFile" : null
}

const HEARING_DAY = /^hearing (?:re)?scheduled (?:for|to) (\d+\/\d+\/\d{4})/i
const hearingDay = (action: string) => HEARING_DAY.exec(action.trim())?.[1]

/**
 * The last thing done to a bill. The Legislature now and then posts the notice
 * of a hearing again, months after it was held and the bill was decided. A
 * notice at the end of a history, of a day an earlier notice named, is passed
 * over.
 */
export function lastDone(actions: string[]): string | undefined {
  let at = actions.length - 1
  for (; at > 0; at--) {
    const day = hearingDay(actions[at])
    if (!day || !actions.slice(0, at).some(a => hearingDay(a) === day)) break
  }
  return actions[at]
}
