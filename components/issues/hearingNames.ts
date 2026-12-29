import { plainName } from "../../functions/src/shared"

export { plainName }

/**
 * How a hearing is named for a reader, and which of the committees' names
 * for their hearings say what the hearing was about.
 *
 * A hearing's title is the committee's own (getStarted/hearings.ts), and many
 * name no subject: "Late Files", "Miscellaneous", "Hearing 4", "Bills", or
 * the committee's name over again. Those are kept as the committee wrote
 * them, but the menu of an issue's hearings puts them after the hearings a
 * reader can choose by subject. Others name a subject in the committee's
 * shorthand ("EOHLC, Misc"). Where MAPLE has a plain name for a hearing
 * (functions/src/shared/hearingNames.ts) it comes first, and the committee's
 * title second.
 */

/** Words that say when or how a bill was filed or grouped, not what it is
 * about. A name made only of these names no subject. */
const PROCEDURAL = new Set(
  (
    "a an and or of the on to for in with by no number hearing hearings public " +
    "written testimony only bill bills legislation matter matters petition " +
    "petitions item items before committee joint relating related relative " +
    "concerning regarding late lately filed file files late-file late-filed " +
    "late-referred referred misc miscellaneous other remaining additional " +
    "general various certain prior session favorable home rule rules local " +
    "locals individual individuals honorary designations"
  ).split(" ")
)

const words = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, " ")
    .split(" ")
    .filter(word => word && !/^\d+$|^[ivx]+$/.test(word))

/** Whether a hearing's name says what it was about. `committee` is the name
 * of the committee that held it. */
export function namesSubject(label: string, committee?: string | null) {
  const own = words(label)
  // A bill's number alone ("H5681") names a bill, not a subject.
  if (own.every(word => PROCEDURAL.has(word) || /^[hs]\d+$/.test(word)))
    return false
  // The committee's own name, or as much of it as was typed.
  const held = new Set(words(committee ?? ""))
  return !own.every(word => held.has(word) || PROCEDURAL.has(word))
}

/** Of the words above, those that do say what kind of bill was heard, though
 * not what any was about. */
const KINDS = new Set(
  "home rule rules local locals individual individuals honorary designations".split(
    " "
  )
)

/**
 * The committee's own topic for a hearing, to quote as the record's; null
 * where it says nothing, like "Bill No", "Hearing 2" or "Late Files", or only
 * the committee's own name. Never a name MAPLE drafted (plainName).
 */
export const officialTopic = (
  label: string | null | undefined,
  committee?: string | null
): string | null => {
  const topic = (label ?? "").trim()
  if (!topic || isBlank(topic)) return null
  const says =
    namesSubject(topic, committee) || words(topic).some(w => KINDS.has(w))
  return says ? wholeWords(topic) : null
}

/** A hearing's name for a menu, where room is short: "Matters concerning
 * public construction" is "Public construction". The hearing's own page gives
 * the name whole. */
export const shortName = (label: string) => {
  const rest = label.replace(
    /^(?:bills|matters|legislation)\s+(?:concerning|regarding|relating to|related to)\s+/i,
    ""
  )
  return rest.charAt(0).toUpperCase() + rest.slice(1)
}

/** A name that is no name at all: "Bill No" and "Bills" are the headings of
 * an agenda's list, left where its topic should be. The page gives the
 * hearing's date instead. */
export const isBlank = (label: string) =>
  /^(bill no\.?|bills?|hearing|public hearing)?$/i.test(label.trim())

/** As much of a hearing's title as the Legislature's record keeps. A longer
 * one is cut there, wherever that falls: "... Health Equity, and Childre". */
const TITLE_LENGTH = 100

/** A title the record cut short, back to its last whole word, and without
 * an "and" left hanging at its end. */
export const wholeWords = (label: string) =>
  label.length < TITLE_LENGTH
    ? label
    : `${label
        .replace(/[\s,;:/&-]*\S*$/, "")
        .replace(/[\s,;:/&-]+(and|or)$/i, "")}…`

const sameWords = (a: string, b: string) => {
  const key = (text: string) =>
    text
      .toLowerCase()
      .replace(/&/g, "and")
      .replace(/[^a-z0-9]+/g, "")
  return key(a) === key(b)
}

/**
 * A hearing's names wherever hearings are listed, so that every list gives
 * the same one: `name` to show first, and `title` to show second, with the
 * hearing's date.
 *
 * The name is the plain name where MAPLE has one, and the title is then the
 * committee's own, as written; it is null where the committee gave none or it
 * says the same as the name. Where MAPLE has no plain name the committee's title is the name, in its short form, and null
 * where the committee gave none: each page has its own words for that.
 */
export function namesOfHearing(hearing: {
  id: number
  label?: string | null
}): { name: string | null; title: string | null } {
  const label = (hearing.label ?? "").trim()
  const own = isBlank(label) ? null : wholeWords(label)
  const plain = plainName(hearing.id)
  if (!plain) return { name: own && shortName(own), title: null }
  return {
    name: plain,
    title: own && !sameWords(shortName(label), plain) ? own : null
  }
}
