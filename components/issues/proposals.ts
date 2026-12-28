import type { IndexedHearing } from "./catalog"
import { shortTitle } from "./shortTitle"
import { Stage, stageOf } from "./stage"
import { End, endIn, Standing, STANDINGS, standingOf } from "./standing"
import { deriveThreads, ThreadBill } from "./threads"

/**
 * The proposals under an issue or a hearing, as one list a reader can search
 * and filter.
 *
 * A proposal is a thread (threads.ts): one idea, under every bill number the
 * Legislature's record gives it. "Proposal" is the word the pages show;
 * "thread" stays the word in the code and the addresses.
 */
export type Proposal = {
  /** Its page's address: its first bill heard, and the hearing. */
  id: string
  hearingId: number
  /** The bill that carries it now, and the name the list shows. */
  billId: string
  title: string
  /** The bills it was heard as whose titles say something the name does not:
   * what a large bill took in, or what a redraft was first called. */
  heardAs: { id: string; title: string }[]
  /** Every bill number it has had, for searching by number. */
  numbers: string[]
  /** How many of its bills were heard at the hearings listed. */
  heardCount: number
  /** The hearings it was heard at, the earliest first. */
  hearings: number[]
  stage: Stage
  /** How it was set aside, where its latest action did that. */
  end: End | null
  /** Whether it is about one city, town or county (isLocal). */
  local: boolean
  /** The time of its latest recorded action; "" where none is dated. */
  last: string
  /** Testimony on MAPLE across its bill numbers, as the bills count it. */
  testimony: number
}

/**
 * Whether a bill is about one place. Cities and towns ask the Legislature for
 * bills of their own (home rule petitions), and those pass far more often
 * than statewide bills do, so a list that mixes them puts a town's trust fund
 * ahead of the bills most readers came for.
 *
 * The Legislature lists the bills that belong to a city or town, and that
 * list is taken as it is. It leaves out some redrafts and Senate bills, so a
 * bill whose title names a city, a town or a county counts too. Neither
 * reads what the bill does.
 */
const PLACE =
  /\b(?:city|cities|town|towns)\b(?: known as the town)? of (?!the commonwealth|this commonwealth|massachusetts)[a-z]|\bcounty of [a-z]|\b(?:barnstable|berkshire|bristol|dukes|essex|franklin|hampden|hampshire|middlesex|nantucket|norfolk|plymouth|suffolk|worcester) county\b/i

export const isLocal = (bill: Pick<ThreadBill, "title" | "city">) =>
  Boolean(bill.city) || PLACE.test(bill.title)

const sameWords = (a: string, b: string) =>
  shortTitle(a).toLowerCase().replace(/\W+/g, " ").trim() ===
  shortTitle(b).toLowerCase().replace(/\W+/g, " ").trim()

/**
 * The proposals some hearings heard. One heard at two hearings, or drawn
 * from bills at several, is listed once, under the earliest. The furthest
 * along come first and, among those level, the one acted on most recently.
 */
export function listProposals(
  hearings: IndexedHearing[],
  bills: Map<string, ThreadBill>,
  now = Date.now()
): Proposal[] {
  const history = (id: string) => {
    const bill = bills.get(id)
    return (bill?.actions ?? []).map((action, i) => ({
      action,
      branch: bill?.branches?.[i] ?? ""
    }))
  }
  const endOfBill = (id: string) => {
    const actions = bills.get(id)?.actions ?? []
    return endIn(actions[actions.length - 1])
  }
  // Bills MAPLE has no copy of are on the agenda all the same, by number.
  const billAt = (id: string): ThreadBill =>
    bills.get(id) ?? { id, title: "", actions: [] }
  const others = [...bills.values()]

  const byCarrier = new Map<string, Proposal & { heard: Set<string> }>()
  for (const hearing of [...hearings].sort(
    (a, b) => a.startsAt - b.startsAt || a.id - b.id
  )) {
    const threads = deriveThreads(hearing.billIds.map(billAt), others)
    for (const thread of threads) {
      const listed = byCarrier.get(thread.carriedBy)
      if (listed) {
        if (!listed.hearings.includes(hearing.id))
          listed.hearings.push(hearing.id)
        thread.heard.forEach(id => listed.heard.add(id))
        listed.numbers = Array.from(
          new Set([...listed.numbers, ...thread.heard, ...thread.later])
        )
        continue
      }
      const numbers = [...thread.heard, ...thread.later]
      const carrier = billAt(thread.carriedBy)
      const title =
        carrier.title ||
        thread.heard.map(id => billAt(id).title).find(Boolean) ||
        ""
      const ends = new Set(thread.heard.map(endOfBill))
      byCarrier.set(thread.carriedBy, {
        id: thread.heard[0],
        hearingId: hearing.id,
        billId: thread.carriedBy,
        title,
        heardAs: [],
        numbers,
        heardCount: 0,
        hearings: [hearing.id],
        stage: stageOf(numbers.map(history), hearing.startsAt < now),
        end:
          endOfBill(thread.carriedBy) ??
          (ends.size === 1 ? [...ends][0] : null),
        local:
          isLocal(carrier) || thread.heard.every(id => isLocal(billAt(id))),
        last: carrier.lastDate ?? "",
        testimony: 0,
        heard: new Set(thread.heard)
      })
    }
  }
  return [...byCarrier.values()]
    .map(({ heard, ...proposal }): Proposal => {
      const seen: string[] = []
      const heardAs = [...heard].flatMap(id => {
        const { title } = billAt(id)
        if (!title || sameWords(title, proposal.title)) return []
        if (seen.some(other => sameWords(other, title))) return []
        seen.push(title)
        return [{ id, title }]
      })
      return {
        ...proposal,
        heardAs,
        heardCount: heard.size,
        testimony: proposal.numbers.reduce(
          (n, id) => n + (bills.get(id)?.testimony ?? 0),
          0
        )
      }
    })
    .sort(furthestFirst)
}

export const standingOfProposal = (p: Pick<Proposal, "stage" | "end">) =>
  standingOf(p.stage, p.end)

/** By where they stand, the furthest along first, then the latest acted on. */
export const furthestFirst = (
  a: Pick<Proposal, "stage" | "end" | "last">,
  b: Pick<Proposal, "stage" | "end" | "last">
) =>
  STANDINGS.indexOf(standingOfProposal(a)) -
    STANDINGS.indexOf(standingOfProposal(b)) || b.last.localeCompare(a.last)

/** The words of a search, each to be found somewhere in a proposal. A bill
 * number is read however it is typed: "H.1234", "h 1234", "H1234". */
const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .replace(/\b([hs])\.?\s*(\d+)\b/g, "$1$2")
    .split(/[^a-z0-9]+/)
    .filter(Boolean)

/** Whether a proposal's name, the names it was heard under or its numbers
 * have every word of a search, each at the start of a word. */
export function matches(proposal: Proposal, text: string) {
  const words = wordsOf(text)
  if (words.length === 0) return true
  const own = wordsOf(
    [
      proposal.title,
      ...proposal.heardAs.map(bill => bill.title),
      ...proposal.numbers
    ].join(" ")
  )
  return words.every(word => own.some(w => w.startsWith(word)))
}

/** Of the bills a proposal was heard as, the first whose title has the
 * search's words where the proposal's own name does not: why it is in the
 * results. */
export function matchedAs(proposal: Proposal, text: string) {
  const words = wordsOf(text)
  if (words.length === 0) return null
  const has = (title: string) => {
    const own = wordsOf(title)
    return words.every(word => own.some(w => w.startsWith(word)))
  }
  if (has(proposal.title)) return null
  return proposal.heardAs.find(bill => has(bill.title)) ?? null
}

/** How many proposals stand at each point. */
export function countStandings(
  proposals: Pick<Proposal, "stage" | "end">[]
): Record<Standing, number> {
  const counts: Record<Standing, number> = {
    law: 0,
    passed: 0,
    advanced: 0,
    waiting: 0,
    aside: 0
  }
  for (const proposal of proposals) counts[standingOfProposal(proposal)]++
  return counts
}
