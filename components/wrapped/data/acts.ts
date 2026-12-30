import { onlyWords } from "../../laws/titles"
import type { LawType, SessionLaw, SessionLawData } from "../types"
import { followLineage, ThreadBill } from "../../../functions/src/shared"

/** An act as the Legislature's API returns it
 * (https://malegislature.gov/api/SessionLaws/2026). */
export type ApiAct = {
  Year: number
  ChapterNumber: string
  /** "Jun 26 2026" */
  ApprovedDate: string
  Title: string
  OriginBill: { BillNumber: string; GeneralCourtNumber: number; Title: string }
}

export type Act = {
  year: number
  chapter: number
  approved: string
  title: string
  bill: string
  billTitle: string
}

const isoDay = (date: string) => {
  const parsed = new Date(`${date} UTC`)
  if (Number.isNaN(parsed.getTime())) throw Error(`Not a date: ${date}`)
  return parsed.toISOString().slice(0, 10)
}

const clean = (title: string) =>
  title.replace(/\s+/g, " ").trim().replace(/\.$/, "")

/**
 * A session's acts, from the API's lists of the years it sat in.
 *
 * The lists go by the day an act was signed. The first of them opens with
 * acts of the session before, signed in its last days, which its origin
 * bill's session tells. And an act signed in January can belong to the year
 * before, under a chapter number the new year uses again: of two with one
 * number, the earlier is last year's.
 */
export function actsOf(court: number, lists: ApiAct[]): Act[] {
  const acts = lists
    .filter(a => a.OriginBill.GeneralCourtNumber === court)
    .map(a => ({
      year: a.Year,
      chapter: Number(a.ChapterNumber),
      approved: isoDay(a.ApprovedDate),
      title: clean(a.Title),
      bill: a.OriginBill.BillNumber,
      billTitle: clean(a.OriginBill.Title)
    }))
    .sort((a, b) => a.approved.localeCompare(b.approved))
  const seen = new Map<string, Act>()
  for (const act of acts) {
    const key = `${act.year}-${act.chapter}`
    const earlier = seen.get(key)
    if (earlier) {
      earlier.year -= 1
      seen.set(`${earlier.year}-${earlier.chapter}`, earlier)
    }
    seen.set(key, act)
  }
  return [...seen.values()].sort(
    (a, b) => a.year - b.year || a.chapter - b.chapter
  )
}

/** What the bills' own records add to an act. */
export function pathOf(bill: string, bills: Map<string, ThreadBill>) {
  const numbers = [...followLineage([bill], bills).reached]
  const days = numbers
    .flatMap(id => bills.get(id)?.dates ?? [])
    .flatMap(date => date?.slice(0, 10) ?? [])
    .sort()
  const conference = numbers.some(id =>
    bills
      .get(id)
      ?.actions.some(a => /^reported from the committee of conference/i.test(a))
  )
  return { numbers, filed: days[0] ?? null, conference }
}

/** What a person decides about a law, which the lists don't say. */
type Decided = Pick<SessionLaw, "type" | "places" | "title" | "person">

/** A sick leave bank, and the few other acts sure to be told by their titles.
 * Any other is left for a person. */
const typeByTitle = (title: string): LawType | null =>
  /sick leave bank for/i.test(title)
    ? "employee"
    : /making (certain )?appropriations/i.test(title)
    ? "budget"
    : null

/** The kinds of acts whose titles often name the one person they are about. */
const NAMES_SOMEONE =
  /sick leave bank|maximum age|age requirement|continue the employment|continued employment|retirement|pension|benefits|widow|surviving spouse/i

export type Built = {
  laws: SessionLaw[]
  /** The acts a person has to look at, and why. */
  look: string[]
}

/**
 * The session's laws as the site keeps them. What a person decided about a
 * law before (its type, its places, the capitals of its title) is kept, as
 * long as the title still has the same words.
 */
export function buildLaws(
  acts: Act[],
  bills: Map<string, ThreadBill>,
  {
    laws: before,
    corrections = {}
  }: Pick<SessionLawData, "laws" | "corrections">
): Built {
  const kept = new Map(before.map(l => [`${l.year}-${l.chapter}`, l]))
  const look: string[] = []
  const laws = acts.map((act): SessionLaw => {
    const key = `${act.year}-${act.chapter}`
    const was: Decided | undefined = kept.get(key)
    const type = was?.type ?? typeByTitle(act.title)
    if (!type) look.push(`${key}: give it a type and places. ${act.title}`)
    if (!was && NAMES_SOMEONE.test(act.title))
      look.push(
        `${key}: if this names a private person, give it a title that doesn't, and person: true. ${act.title}`
      )
    const named =
      onlyWords(act.title) === onlyWords(act.billTitle)
        ? act.billTitle
        : `An Act${act.title.toLowerCase().slice("an act".length)}`
    const same =
      was && (was.person || onlyWords(was.title) === onlyWords(act.title))
    if (!same && named !== act.billTitle)
      look.push(`${key}: check the title's capitals. ${named}`)
    const { numbers, filed, conference } = pathOf(act.bill, bills)
    return {
      year: act.year,
      chapter: act.chapter,
      approved: corrections[key] ?? act.approved,
      type: type ?? "statewide",
      places: was?.places ?? [],
      title: same ? was.title : named,
      ...(was?.person && { person: true as const }),
      bill: act.bill,
      numbers,
      filed: filed ?? act.approved,
      ...(conference && { conference: true as const })
    }
  })
  return { laws, look }
}
