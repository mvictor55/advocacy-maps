import { coversMany, placeOfAny, subIssueOf } from "../../functions/src/shared"
import type { IssueKey } from "../getStarted/issues"
import { sessionLawData } from "../wrapped/data"
import { lawKey } from "../wrapped/stats"
import type { SessionLaw } from "../wrapped/types"

/** Where a law is among the issues: the issue and the part of it that the
 * bill it came from was sorted into (functions/src/shared/subIssues.ts), so a
 * law and its proposal are always in one place. */
export type LawPlace = {
  issue: IssueKey
  part: number
  /** The part's own name; null for the bills that fit none. */
  name: string | null
}

/** A budget or a bond act covers many subjects and is under no issue. */
export const MANY = "many"

export async function placeOfLaw(
  court: number,
  law: Pick<SessionLaw, "bill" | "numbers">
): Promise<LawPlace | typeof MANY | null> {
  if (await coversMany(court, law.bill)) return MANY
  const ids = [law.bill, ...law.numbers.filter(id => id !== law.bill)]
  const place = await placeOfAny(
    court,
    ids.map(id => ({ id, title: "" }))
  )
  return (
    place && {
      issue: place.issue,
      part: place.part,
      name: subIssueOf(place.part)?.name ?? null
    }
  )
}

/** The places of a session's laws, by law. */
export async function placesOfLaws(court: number, laws: SessionLaw[]) {
  const places = await Promise.all(laws.map(law => placeOfLaw(court, law)))
  return Object.fromEntries(
    laws.map((law, i) => [lawKey(law), places[i]])
  ) as Record<string, LawPlace | typeof MANY | null>
}

/** As much of a law as a link to its page takes. */
export type LawRef = Pick<SessionLaw, "year" | "chapter" | "approved" | "title">

const refOf = ({ year, chapter, approved, title }: SessionLaw): LawRef => ({
  year,
  chapter,
  approved,
  title
})

/** The laws whose text came from any of some bills of a session: for the pages
 * of a bill and a proposal, whose own word for it is only "Became law".
 * Most have none or one; two bills filed under one title can both pass. */
export const lawsFrom = (court: number, bills: readonly string[]): LawRef[] =>
  (sessionLawData(court)?.laws ?? [])
    .filter(law => bills.includes(law.bill))
    .map(refOf)

/** The laws a bill is behind: the one it became or, for an earlier number, a
 * companion or a text one chamber offered, those the record ties it to. */
export type LawOfBill = LawRef & { became: boolean }

export const lawsOfBill = (court: number, bill: string): LawOfBill[] =>
  (sessionLawData(court)?.laws ?? [])
    .filter(law => law.numbers.includes(bill))
    .map(law => ({ ...refOf(law), became: law.bill === bill }))

/** The laws an issue's page tells of. */
export type IssueLaws = {
  /** Those that apply across the state, newest first. */
  statewide: LawRef[]
  /** How many more there are: for one place or person, or that name a day. */
  others: number
}

const STATEWIDE = ["statewide", "ballot"]

export const isStatewide = (law: Pick<SessionLaw, "type">) =>
  STATEWIDE.includes(law.type)

export async function lawsOfIssue(
  court: number,
  issue: string
): Promise<IssueLaws | null> {
  const laws = sessionLawData(court)?.laws
  if (!laws) return null
  const places = await placesOfLaws(court, laws)
  const here = laws.filter(law => {
    const place = places[lawKey(law)]
    return place && place !== MANY && place.issue === issue
  })
  if (here.length === 0) return null
  const statewide = here.filter(isStatewide)
  return {
    statewide: statewide
      .sort((a, b) => b.approved.localeCompare(a.approved))
      .map(refOf),
    others: here.length - statewide.length
  }
}
