/**
 * Which of the committees' names for their hearings say what the hearing was
 * about.
 *
 * A hearing's name is the committee's own (getStarted/hearings.ts), and many
 * name no subject: "Late Files", "Miscellaneous", "Hearing 4", "Bills", or
 * the committee's name over again. Those are kept as the committee wrote
 * them, but the menu of an issue's hearings puts them after the hearings a
 * reader can choose by subject.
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
