import type { Proposal } from "../../components/issues/proposals"

/** A hearing with fewer sorted proposals than this says nothing. */
export const FEWEST_SORTED = 5
/** The share of them one part has to hold. */
export const MOSTLY = 0.7

type Hearing = { id: number; startsAt: number; billIds: string[] }
type Sorted = Pick<Proposal, "numbers" | "under">

/** A hearing most of whose proposals are in one part. */
export type HearingLean<H extends Hearing, P extends Sorted = Proposal> = {
  hearing: H
  /** How many sorted proposals it heard, and how many of them that part has. */
  sorted: number
  most: number
  /** One of them, for the part's name. */
  example: P
  elsewhere: P[]
}

export type ReviewRow<H extends Hearing, P extends Sorted> = {
  proposal: P
  /** The hearings it stands apart at, the earliest first. */
  at: { hearing: H; lean: HearingLean<H, P> }[]
}

const placeKey = ({ under }: Sorted) => `${under!.issue}/${under!.part}`

/**
 * The proposals to look at. A proposal counts once at a hearing, however many
 * of its bill numbers were on the agenda, and has one row, however many
 * hearings it stands apart at. The part number 0, "Other", is no subject, so
 * a hearing never leans to it.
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
    const groups = new Map<string, P[]>()
    for (const p of heard)
      groups.set(placeKey(p), [...(groups.get(placeKey(p)) ?? []), p])
    const most = [...groups.values()]
      .filter(([p]) => p.under!.part !== 0)
      .sort((a, b) => b.length - a.length)[0]
    if (!most || most.length < heard.length * mostly) continue
    const lean = {
      hearing,
      sorted: heard.length,
      most: most.length,
      example: most[0],
      elsewhere: heard.filter(p => !most.includes(p))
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
