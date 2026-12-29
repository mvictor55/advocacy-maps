/** How fast testimony emails go out, the same for every person, bill and
 * organization. In plain words in docs/testimony-emails.md, for publishing:
 * change the two together. Pure. */

const HOUR = 60 * 60 * 1000

export const PACING = {
  /** The most emails one office gets in an hour, unless they are urgent. */
  perOfficePerHour: 20,
  /** An email is urgent this long before the hearing, deadline or vote it has
   * to reach the office for. Urgent ones go first, whatever the limit. */
  urgentWithin: 24 * HOUR,
  /** How long before the hearing or deadline, whichever is first, the
   * committee is sent the number of co-signers. */
  cosignTotalBefore: 3 * HOUR
}

export type WaitingEmail = {
  id: string
  /** The addresses it goes to, each an office. */
  offices: string[]
  /** When its author approved it, in milliseconds. */
  approvedAt: number
  /** The hearing, deadline or scheduled vote it must not miss. */
  neededBy?: number
}

/** How one office has chosen to get this mail. Nothing sets one yet: when an
 * office can choose, its choice is read here and wins over the rule. */
export type OfficeChoice = { perHour?: number }

/** Offices are told apart by address, however it is typed. */
export const officeKey = (address: string) => address.trim().toLowerCase()

const isUrgent = (e: WaitingEmail, now: number) =>
  e.neededBy !== undefined &&
  e.neededBy > now &&
  e.neededBy - now <= PACING.urgentWithin

/** The emails to send now, in order.
 *
 * Urgent ones go first, soonest need first, and all of them go. The rest go
 * oldest first, while every office they are for has had fewer than its limit
 * in the last hour. An office never gets a newer one while an older one
 * waits for it. */
export function emailsToSend(
  waiting: WaitingEmail[],
  /** How many each office was sent in the last hour, by officeKey. */
  lastHour: ReadonlyMap<string, number>,
  now: number,
  choiceOf: (office: string) => OfficeChoice | undefined = () => undefined
): string[] {
  const sent = new Map(lastHour)
  const officesOf = (e: WaitingEmail) => [...new Set(e.offices.map(officeKey))]
  const count = (e: WaitingEmail) =>
    officesOf(e).forEach(o => sent.set(o, (sent.get(o) ?? 0) + 1))
  const byAge = (a: WaitingEmail, b: WaitingEmail) =>
    a.approvedAt - b.approvedAt || (a.id < b.id ? -1 : 1)

  const urgent = waiting
    .filter(e => isUrgent(e, now))
    .sort((a, b) => a.neededBy! - b.neededBy! || byAge(a, b))
  urgent.forEach(count)

  const holding = new Set<string>()
  const rest = waiting
    .filter(e => !isUrgent(e, now))
    .sort(byAge)
    .filter(e => {
      const offices = officesOf(e)
      const room = offices.every(
        o =>
          !holding.has(o) &&
          (sent.get(o) ?? 0) < (choiceOf(o)?.perHour ?? PACING.perOfficePerHour)
      )
      if (room) count(e)
      else offices.forEach(o => holding.add(o))
      return room
    })
  return [...urgent, ...rest].map(e => e.id)
}
