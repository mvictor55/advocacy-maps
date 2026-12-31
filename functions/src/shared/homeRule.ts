/**
 * Home rule petitions: a city's or town's own request for a law that applies
 * there alone, which it has to approve first (Article 89 of the Amendments to
 * the Massachusetts Constitution, section 8).
 *
 * A fixed rule tells them, from the Legislature's own note on how a bill came
 * in: "[Local Approval Received.]". MAPLE does not confirm the local vote. The
 * list of a city's bills on malegislature.gov is not used: it has some that
 * were not approved locally, and leaves out some that were.
 *
 * It is the rule of ticket 2324 in codeforboston/maple, with the changes
 * settled there, and in a file of its own so that the ticket's bill search can
 * use it as it is.
 */

/** What of a bill's record the rule reads. */
export type PetitionNote = {
  /** What kind of document it is: "Bill", "Order". */
  type?: string | null
  /** How it came in, as the Legislature prints it over the bill. */
  pinslip?: string | null
}

/** Why a bill counts: the Legislature's note, the words of the petition, or a
 * bill before it that does. */
export type HomeRuleBasis = "notation" | "statement" | "earlier"

const NOTATION = /\[Local Approval Received\.?\]/i

/** "(with the approval of the mayor and city council)", "(by vote of the
 * town)". */
const STATEMENT = /\((?:by (?:the )?vote of|with the approval of)[^)]*\)/gi

/** A county's commissioners can approve a bill about one of its employees,
 * which makes it no city's or town's petition. */
const COUNTY = /county commissioners/i

/** A study order quotes the petitions it gathers. */
const isOrder = ({ type }: PetitionNote) => /\border$/i.test(type ?? "")

/** Whether a bill's own record says that its city or town approved it, and
 * how. */
export function localApproval(note: PetitionNote): HomeRuleBasis | null {
  const pinslip = note.pinslip ?? ""
  if (isOrder(note)) return null
  if (NOTATION.test(pinslip)) return "notation"
  return (pinslip.match(STATEMENT) ?? []).some(words => !COUNTY.test(words))
    ? "statement"
    : null
}

/**
 * The home rule petitions among some bills, each with why it counts. A new
 * draft of one, and a bill put in its place, is one too, though its own record
 * seldom has the note.
 *
 * Where a bill was written from several and only some of them are home rule
 * petitions, it is none, and is in `mixed` for a person to look at.
 */
export function homeRuleAmong<B extends { id: string }>(
  bills: Iterable<B>,
  /** What a bill's own record says (localApproval). */
  approvalOf: (bill: B) => HomeRuleBasis | null | undefined,
  /** The bills one was written from or put in the place of. */
  writtenFrom: (id: string) => readonly string[]
): { petitions: Map<string, HomeRuleBasis>; mixed: string[] } {
  const all = new Map(Array.from(bills, bill => [bill.id, bill]))
  const petitions = new Map<string, HomeRuleBasis>()
  const mixed: string[] = []
  // Each once, so that a record that goes round in a circle comes to an end.
  const looked = new Set<string>()
  const isPetition = (id: string): boolean => {
    const bill = all.get(id)
    if (!bill || looked.has(id)) return petitions.has(id)
    looked.add(id)
    const own = approvalOf(bill)
    if (own) petitions.set(id, own)
    else {
      const before = writtenFrom(id).filter(other => all.has(other))
      const count = before.filter(isPetition).length
      if (count > 0 && count === before.length) petitions.set(id, "earlier")
      else if (count > 0) mixed.push(id)
    }
    return petitions.has(id)
  }
  for (const id of all.keys()) isPetition(id)
  return { petitions, mixed }
}
