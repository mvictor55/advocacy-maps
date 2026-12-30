import type { ConferenceStatus } from "functions/src/conferences/types"
import type { LawPlace } from "../laws/places"
import type { LawBrief } from "../laws/StatewideLaws"

/** The kinds of law the page sorts a session's acts into. */
export const LAW_TYPES = [
  "local",
  "employee",
  "statewide",
  "budget",
  "commemorative",
  "borrowing",
  "ballot"
] as const

export type LawType = (typeof LAW_TYPES)[number]

/** One act in the session laws: chapter `chapter` of the Acts of `year`. */
export type SessionLaw = {
  year: number
  chapter: number
  /** The approval date the Legislature lists for the act ("2025-11-26"). */
  approved: string
  type: LawType
  /** For a local law, the cities, towns or districts it names. */
  places: string[]
  /** The act's official title. Where that names a private person (a sick
   * leave bank, a waiver of an age limit), a short description of MAPLE's in
   * its place, with `person`. */
  title: string
  person?: true
  /** The bill that became the law, as the Legislature's list of acts has it. */
  bill: string
  /** Every bill number the record ties to that bill, itself first
   * (functions/src/shared/lineage.ts). */
  numbers: string[]
  /** The first day on any of those bills' records. */
  filed: string
  /** Whether a conference committee wrote its final text. */
  conference?: true
}

/** An annual budget, with the range of its outside sections. */
export type SessionBudget = {
  fiscalYear: string
  year: number
  chapter: number
  approved: string
  firstSection: number
  lastSection: number
  /** The state budget site's list of the budget's outside sections. */
  sectionsUrl: string
}

/** A session's laws, as stored in components/wrapped/data. */
export type SessionLawData = {
  court: number
  /** When the Legislature's lists were read ("2026-12-11"). */
  readOn: string
  /** The Legislature's session law list for each year. */
  sources: Record<string, string>
  /** Approval dates the lists have wrong, by law ("2026-187"): both the act's
   * own text and its bill's record give another day. */
  corrections?: Record<string, string>
  laws: SessionLaw[]
  budgets: SessionBudget[]
}

/** A conference committee, as the page lists it. */
export type WrappedConference = {
  id: string
  court: number
  name: string
  status: ConferenceStatus
}

export type WrappedPageProps = {
  data: SessionLawData
  /** Where each law is among the issues, by law ("2026-113"). */
  places: Record<string, LawPlace | "many" | null>
  /** What the statewide laws do, in a line, by law. */
  briefs: Record<string, LawBrief>
  /** Null where the conferences could not be loaded. */
  conferences: WrappedConference[] | null
}

/** What the explorer narrows the laws to. */
export type LawFilters = {
  type?: LawType
  place?: string
  /** An issue's key, or "many" for the acts that cover many subjects. */
  issue?: string
  /** A month, "2026-08". */
  month?: string
  /** Words to find in a law's title, place, chapter or bill numbers. */
  q?: string
}

export type LawSort = "newest" | "oldest"
