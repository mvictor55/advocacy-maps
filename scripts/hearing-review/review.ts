import type { Proposal, SortedUnder } from "../../components/issues/proposals"

/** A hearing with fewer sorted proposals than this says nothing. */
export const FEWEST_SORTED = 5
/** The share of them one sub-issue has to hold. */
export const MOSTLY = 0.7

type Hearing = { id: number; startsAt: number; billIds: string[] }
type Sorted = Pick<Proposal, "numbers" | "under">

/** A hearing most of whose proposals have one sub-issue. */
export type HearingLean<H extends Hearing, P extends Sorted = Proposal> = {
  hearing: H
  /** How many sorted proposals it heard, and how many of them have that
   * sub-issue. */
  sorted: number
  most: number
  /** The sub-issue. */
  place: SortedUnder
  elsewhere: P[]
}

export type ReviewRow<H extends Hearing, P extends Sorted> = {
  proposal: P
  /** The hearings it stands apart at, the earliest first. */
  at: { hearing: H; lean: HearingLean<H, P> }[]
}

const placeKey = ({ issue, part }: SortedUnder) => `${issue}/${part}`

/**
 * The proposals to look at. A proposal counts once at a hearing, however many
 * of its bill numbers were on the agenda, and has one row, however many
 * hearings it stands apart at. The sub-issue number 0, "Other", is no subject,
 * so a hearing never leans to it.
 */
export function reviewRows<H extends Hearing, P extends Sorted>(
  hearings: H[],
  proposals: P[],
  {
    least = FEWEST_SORTED,
    mostly = MOSTLY,
    leans = []
  }: { least?: number; mostly?: number; leans?: HearingLean<H, P>[] } = {}
): ReviewRow<H, P>[] {
  const byBill = new Map(
    proposals.flatMap(p => p.numbers.map(id => [id, p] as const))
  )
  const rows = new Map<P, ReviewRow<H, P>>()
  for (const hearing of [...hearings].sort(
    (a, b) => a.startsAt - b.startsAt || a.id - b.id
  )) {
    const heard = Array.from(
      new Set(hearing.billIds.flatMap(id => byBill.get(id) ?? []))
    )
    if (heard.length < least) continue
    const groups = new Map<string, { place: SortedUnder; has: P[] }>()
    for (const p of heard)
      for (const place of p.under!) {
        const group = groups.get(placeKey(place)) ?? { place, has: [] }
        group.has.push(p)
        groups.set(placeKey(place), group)
      }
    const [lead] = [...groups.values()]
      .filter(({ place }) => place.part !== 0)
      .sort((a, b) => b.has.length - a.has.length)
    if (!lead || lead.has.length < heard.length * mostly) continue
    const lean = {
      hearing,
      sorted: heard.length,
      most: lead.has.length,
      place: lead.place,
      elsewhere: heard.filter(p => !lead.has.includes(p))
    }
    leans.push(lean)
    for (const proposal of lean.elsewhere) {
      const row = rows.get(proposal) ?? { proposal, at: [] }
      row.at.push({ hearing, lean })
      rows.set(proposal, row)
    }
  }
  return [...rows.values()]
}

const cell = (value: string) =>
  /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value

export const toCsv = (rows: Record<string, string>[]) =>
  [Object.keys(rows[0] ?? {}), ...rows.map(row => Object.values(row))]
    .map(row => row.map(cell).join(",") + "\n")
    .join("")

/** A CSV file's rows, by the names of its columns. */
export function readCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [[""]]
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    const row = rows[rows.length - 1]
    if (quoted && char === '"' && text[i + 1] === '"') {
      row[row.length - 1] += '"'
      i++
    } else if (char === '"') quoted = !quoted
    else if (char === "," && !quoted) row.push("")
    else if (char === "\n" && !quoted) rows.push([""])
    else if (char !== "\r" || quoted) row[row.length - 1] += char
  }
  const [names, ...rest] = rows.filter(row => row.length > 1)
  return rest.map(row =>
    Object.fromEntries((names ?? []).map((name, i) => [name, row[i] ?? ""]))
  )
}
