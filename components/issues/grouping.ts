/** A document on a hearing's agenda, as the legislature's API gives it. */
export type AgendaDocument = {
  BillNumber: string | null
  GeneralCourtNumber: number
  Title: string
}

export type Agenda = {
  Topic?: string | null
  DocumentsInAgenda?: AgendaDocument[] | null
}

/** A bill on an agenda: its id, its court and its title. */
export type AgendaBill = { id: string; court: number; title: string }

/**
 * Every bill on a hearing's agendas, once each, in the order the hearing
 * lists them. A hearing can have several agendas, and a bill can be on more
 * than one. A document with no bill number is left out.
 */
export function agendaBills(agendas: Agenda[] | null | undefined) {
  const seen = new Set<string>()
  const bills: AgendaBill[] = []
  for (const agenda of agendas ?? []) {
    for (const doc of agenda.DocumentsInAgenda ?? []) {
      const id = doc.BillNumber?.trim()
      if (!id || seen.has(id)) continue
      seen.add(id)
      bills.push({
        id,
        court: doc.GeneralCourtNumber,
        title: doc.Title.trim()
      })
    }
  }
  return bills
}

/**
 * What a hearing was on, in the legislature's words: its agendas' topic where
 * they share one, else the hearing's description. Null where it has neither.
 */
export function hearingTopic(
  agendas: Agenda[] | null | undefined,
  description: string | null | undefined
) {
  const topics = new Set(
    (agendas ?? []).flatMap(a => (a.Topic?.trim() ? [a.Topic.trim()] : []))
  )
  if (topics.size === 1) return [...topics][0]
  return description?.trim() || null
}

/**
 * Titles match when they differ only in letter case, spacing and the form of
 * their verbs: the House and Senate often file one bill as "An Act to
 * prevent…" and "An Act preventing…". Each word loses a closing "ing" or "e",
 * and the "to" that opens the title is dropped. Titles that differ in any
 * other word stay apart: telling those from different bills takes judgment
 * this does not have.
 */
const titleKey = (title: string) =>
  title
    .trim()
    .toLowerCase()
    .replace(/^an act\s+/, "")
    .replace(/^to\s+/, "")
    .split(/\s+/)
    .map(word => word.replace(/ing$/, "").replace(/e$/, ""))
    .join(" ")

/** Senate bills before House bills, as the conference pages order the
 * chambers, then by number. */
const byChamberThenNumber = (a: { id: string }, b: { id: string }) => {
  const chamber = (id: string) => (id.startsWith("S") ? 0 : 1)
  const number = (id: string) => Number(id.replace(/\D+/g, "")) || 0
  return (
    chamber(a.id) - chamber(b.id) ||
    number(a.id) - number(b.id) ||
    a.id.localeCompare(b.id)
  )
}

/**
 * Bills gathered by title, so a House bill sits with its Senate companion.
 * Groups keep the order their first bill had; a group shows the title as that
 * first bill spells it.
 */
export function groupByTitle<T extends { id: string; title: string }>(
  bills: T[]
): { title: string; bills: T[] }[] {
  const groups = new Map<string, { title: string; bills: T[] }>()
  for (const bill of bills) {
    // Bills MAPLE has no title for have nothing in common.
    const key = titleKey(bill.title) || bill.id
    const group = groups.get(key)
    if (group) group.bills.push(bill)
    else groups.set(key, { title: bill.title, bills: [bill] })
  }
  return [...groups.values()].map(g => ({
    title: g.title,
    bills: [...g.bills].sort(byChamberThenNumber)
  }))
}
