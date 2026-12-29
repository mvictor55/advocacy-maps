import {
  areCompanions,
  filedTitleKey,
  AsideNumber,
  proposalStands
} from "../../functions/src/shared"
import type { IssueKey } from "../getStarted/issues"
import type { PartId } from "./address"
import type { IndexedHearing } from "./catalog"
import { sameMeaning, withoutSmallWords } from "./searchWords"
import { petitionOf } from "./petition"
import type { SentTo } from "./record"
import { shortTitle } from "./shortTitle"
import { Stage, stageOf, STAGES } from "./stage"
import { asPetition, End, Standing, STANDINGS, standingOf } from "./standing"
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
  /** Its page's address: its first bill heard, and the hearing. One no
   * committee has heard yet has no hearing, and so no page but its bill's. */
  id: string
  hearingId: number | null
  /** The issue and the part its page is under, where that is not its hearing
   * under the issue of the list: in an issue that goes by sub-issues, one of
   * those (or none yet), and for a proposal another issue has, that issue. */
  under?: { issue: IssueKey; part: PartId }
  /** The other issues whose committees heard it, whose pages the record puts
   * it on too (withPlaces, record.ts). */
  also?: IssueKey[]
  /** The other issues MAPLE chose to list it under as well (chosenIn in
   * functions/src/shared/issueRecord.ts). */
  alsoChosen?: IssueKey[]
  /** Whether that choice is why the list's own issue has it. */
  chosen?: true
  /** The bill that carries it now, and the name the list shows. */
  billId: string
  title: string
  /** The bills it was heard as whose titles say something the name does not:
   * what a large bill took in, or what a redraft was first called. */
  heardAs: { id: string; title: string }[]
  /** Every bill number it has had, for searching by number. */
  numbers: string[]
  /** How many of its bills the list holds: those heard at the hearings
   * listed or, where none was, those a committee has. */
  heardCount: number
  /** The hearings it was heard at, the earliest first; none where it is
   * still to be heard. */
  hearings: number[]
  /** Every hearing it was at, whichever committee held it, and the committee
   * it was sent to where it has had none (record.ts); only in an issue whose
   * pages show the record. */
  heardBy?: number[]
  sentTo?: SentTo | null
  stage: Stage
  /** How it was set aside, where every number of it was; for an initiative
   * petition, where it stands with the voters. */
  end: End | null
  /** The numbers of it that were set aside, and how, where others are not. */
  aside?: AsideNumber[]
  /** Whether it is about one city, town or county (isLocal). */
  local: boolean
  /** The time of its latest recorded action; "" where none is dated. */
  last: string
  /** Testimony on MAPLE across its bill numbers, as the bills count it. */
  testimony: number
  /** Co-signs of that testimony, counted apart. */
  cosigns: number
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

const wording = (title: string) =>
  shortTitle(title).toLowerCase().replace(/\W+/g, " ").trim()

const sameWords = (a: string, b: string) => wording(a) === wording(b)

/** Whether a bill's history has a hearing whose day has come. Some hearings
 * are on a bill's record and not on MAPLE's list of hearings. */
export const wasHeard = (actions: string[], now = Date.now()) =>
  actions.some(action => {
    const day =
      /^hearing (?:re)?scheduled (?:for|to) (\d+)\/(\d+)\/(\d{4})/i.exec(action)
    return day !== null && Date.UTC(+day[3], +day[1] - 1, +day[2]) < now
  })

/** Which numbers of a proposal have been heard, for telling a live one that
 * waits for its hearing from one that has had it: those heard at a hearing
 * that was held, and those whose own record has a hearing. */
export const heardIn =
  (
    heard: string[],
    bills: Map<string, ThreadBill>,
    held: boolean,
    now = Date.now()
  ) =>
  (id: string) =>
    (held && heard.includes(id)) || wasHeard(bills.get(id)?.actions ?? [], now)

/**
 * The proposals some hearings heard. One heard at two hearings, or drawn
 * from bills at several, is listed once, under the earliest. The furthest
 * along come first and, among those level, the one acted on most recently.
 *
 * `inCommittee` holds the bills an issue's committees have before them. Those
 * no hearing here heard are listed too: in a new session that is every bill
 * until the hearings begin. One that shares its title with a proposal that
 * was heard is a number of that proposal.
 *
 * `elsewhere` holds bills heard where these hearings do not reach, that share
 * a title with one heard here. They are not listed, and one that is the
 * companion of a proposal here is a number of it.
 *
 * However its numbers came together, a proposal stands where the furthest of
 * those not set aside stands, and that one carries it
 * (functions/src/shared/stands.ts).
 */
export function listProposals(
  hearings: IndexedHearing[],
  bills: Map<string, ThreadBill>,
  {
    now = Date.now(),
    inCommittee = [],
    elsewhere = []
  }: { now?: number; inCommittee?: string[]; elsewhere?: string[] } = {}
): Proposal[] {
  const history = (id: string) => {
    const bill = bills.get(id)
    return (bill?.actions ?? []).map((action, i) => ({
      action,
      branch: bill?.branches?.[i] ?? ""
    }))
  }
  // Bills MAPLE has no copy of are on the agenda all the same, by number.
  const billAt = (id: string): ThreadBill =>
    bills.get(id) ?? { id, title: "", actions: [] }
  const others = [...bills.values()]
  const furthest = (numbers: string[]) =>
    STAGES.indexOf(stageOf(numbers.map(history)))
  const joined = (numbers: string[], more: string[]) =>
    Array.from(new Set([...numbers, ...more]))

  // Where each stands is read at the end, from all its numbers.
  type Listed = Omit<Proposal, "stage" | "end" | "aside" | "local" | "last"> & {
    heard: Set<string>
    held: boolean
  }
  const byCarrier = new Map<string, Listed>()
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
        listed.numbers = joined(listed.numbers, [
          ...thread.heard,
          ...thread.later
        ])
        continue
      }
      const numbers = [...thread.heard, ...thread.later]
      const carrier = billAt(thread.carriedBy)
      const title =
        carrier.title ||
        thread.heard.map(id => billAt(id).title).find(Boolean) ||
        ""
      byCarrier.set(thread.carriedBy, {
        id: thread.heard[0],
        hearingId: hearing.id,
        billId: thread.carriedBy,
        title,
        heardAs: [],
        numbers,
        heardCount: 0,
        hearings: [hearing.id],
        held: hearing.startsAt < now,
        testimony: 0,
        cosigns: 0,
        heard: new Set(thread.heard)
      })
    }
  }

  const startOf = ({ hearingId }: Listed) =>
    hearings.find(h => h.id === hearingId)?.startsAt ?? 0
  const merge = (whole: Listed, part: Listed) => {
    whole.numbers = joined(whole.numbers, part.numbers)
    part.heard.forEach(id => whole.heard.add(id))
    whole.held ||= part.held
    whole.hearings = hearings
      .filter(h => [...whole.hearings, ...part.hearings].includes(h.id))
      .sort((a, b) => a.startsAt - b.startsAt || a.id - b.id)
      .map(h => h.id)
  }

  // Bills heard apart from the rest of their proposal make one of their own
  // above. Where the record leads from one to the bill that carries another,
  // or another has its every number, and the other got further or has the
  // same title, the two are one.
  const reached = new Map(
    [...byCarrier.keys()].map(id => [id, furthest([id])] as const)
  )
  for (const [carrier, part] of [...byCarrier]) {
    const further = (other: string) =>
      reached.get(other)! - reached.get(carrier)!
    const whole = [...byCarrier].find(
      ([id, other]) =>
        id !== carrier &&
        (part.numbers.includes(id) ||
          part.numbers.every(n => other.numbers.includes(n))) &&
        (further(id) > 0 ||
          (further(id) === 0 &&
            sameWords(other.title, part.title) &&
            other.numbers.length >= part.numbers.length))
    )?.[1]
    if (!whole) continue
    byCarrier.delete(carrier)
    merge(whole, part)
  }

  // A House bill and its Senate companion heard on different days
  // (functions/src/shared/companions.ts).
  const underTitle = new Map<string, Map<string, ThreadBill[]>>()
  for (const [carrier, { numbers }] of byCarrier)
    for (const id of numbers) {
      const bill = billAt(id)
      const key = filedTitleKey(bill.title)
      if (!key) continue
      const parts = underTitle.get(key) ?? new Map<string, ThreadBill[]>()
      parts.set(carrier, [...(parts.get(carrier) ?? []), bill])
      underTitle.set(key, parts)
    }
  for (const parts of underTitle.values()) {
    if (!areCompanions([...parts.values()])) continue
    const [first, second] = [...parts.keys()]
      .map(id => byCarrier.get(id))
      .sort((a, b) => (a && b ? startOf(a) - startOf(b) : 0))
    // Either can be part of another by now.
    if (first && second) {
      merge(first, second)
      byCarrier.forEach((part, id) => part === second && byCarrier.delete(id))
    }
  }

  for (const thread of deriveThreads(elsewhere.map(billAt), others)) {
    const companion = [...byCarrier.values()].find(({ numbers }) => {
      const pairs = thread.heard.flatMap(id => {
        const key = filedTitleKey(billAt(id).title)
        const same = (ids: string[]) =>
          ids.map(billAt).filter(b => filedTitleKey(b.title) === key)
        return key ? [[same(numbers), same(thread.heard)]] : []
      })
      return pairs.some(
        pair => pair.every(side => side.length > 0) && areCompanions(pair)
      )
    })
    if (companion)
      companion.numbers = joined(companion.numbers, [
        ...thread.heard,
        ...thread.later
      ])
  }

  const listedAs = new Map<string, string>()
  const byTitle = new Map<string, string>()
  for (const [carrier, { numbers }] of byCarrier)
    for (const id of numbers) {
      listedAs.set(id, carrier)
      const title = wording(billAt(id).title)
      if (title) byTitle.set(title, carrier)
    }
  const unheard = inCommittee.filter(id => !listedAs.has(id))
  for (const thread of deriveThreads(unheard.map(billAt), others)) {
    const numbers = [...thread.heard, ...thread.later]
    const same =
      numbers.map(id => listedAs.get(id)).find(Boolean) ??
      byTitle.get(wording(billAt(thread.carriedBy).title))
    const listed = same === undefined ? undefined : byCarrier.get(same)
    const carrier = billAt(thread.carriedBy)
    if (listed) {
      listed.numbers = joined(listed.numbers, numbers)
      continue
    }
    byCarrier.set(thread.carriedBy, {
      id: thread.heard[0],
      hearingId: null,
      billId: thread.carriedBy,
      title: carrier.title,
      heardAs: [],
      numbers,
      heardCount: 0,
      hearings: [],
      held: thread.heard.some(id => wasHeard(billAt(id).actions, now)),
      testimony: 0,
      cosigns: 0,
      heard: new Set(thread.heard)
    })
  }

  // What joined a proposal above can have brought a number another has: a new
  // draft of two bills that neither one's own record names, or one that two
  // hearings' bills went into. A number is one proposal's, so those are one,
  // under the earlier hearing and, among those of one day, the fuller.
  const holds = new Map<string, Listed>()
  const byDay = [...byCarrier].sort(
    ([, a], [, b]) =>
      (startOf(a) || Infinity) - (startOf(b) || Infinity) ||
      b.numbers.length - a.numbers.length
  )
  for (const [carrier, part] of byDay) {
    const wholes = new Set(part.numbers.flatMap(id => holds.get(id) ?? []))
    const [whole, ...rest] = wholes
    if (whole) {
      for (const other of [part, ...rest]) merge(whole, other)
      byCarrier.delete(carrier)
      byCarrier.forEach((l, id) => rest.includes(l) && byCarrier.delete(id))
    }
    for (const id of (whole ?? part).numbers) holds.set(id, whole ?? part)
  }

  return [...byCarrier.values()]
    .map(({ heard, held, ...listed }): Proposal => {
      // Read from all its numbers, however they came together.
      const { carriedBy, stage, end, live, aside } = proposalStands(
        listed.numbers,
        bills,
        heardIn([...heard], bills, held, now)
      )
      const carrier = billAt(carriedBy)
      const proposal = {
        ...listed,
        billId: carriedBy,
        title: carrier.title || listed.title
      }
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
        ...asPetition(petitionOf(carrier, now), stage, end),
        ...(live.length > 0 && aside.length > 0 && { aside }),
        local: isLocal(carrier) || [...heard].every(id => isLocal(billAt(id))),
        last: carrier.lastDate ?? "",
        heardAs,
        heardCount: heard.size,
        testimony: proposal.numbers.reduce(
          (n, id) => n + (bills.get(id)?.testimony ?? 0),
          0
        ),
        cosigns: proposal.numbers.reduce(
          (n, id) => n + (bills.get(id)?.cosigns ?? 0),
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

/** What a search looks for: its words without the small ones, and the same
 * with the words that mean the same (searchWords.ts). */
const lookedFor = (words: string[]) =>
  [words, ...sameMeaning(words)]
    .map(withoutSmallWords)
    .filter(list => list.length > 0)

/** Whether some text has every word of one of the lists, each at the start
 * of a word. */
const hasEvery = (text: string, lists: string[][]) => {
  const own = wordsOf(text)
  return lists.some(list =>
    list.every(word => own.some(w => w.startsWith(word)))
  )
}

/** Whether a proposal's name, the names it was heard under or its numbers
 * have every word of a search, or words that mean the same, each at the
 * start of a word. Small words are passed over, unless nothing else has
 * been typed yet: the list narrows as its reader types. */
export function matches(
  proposal: Pick<Proposal, "title" | "heardAs" | "numbers">,
  text: string
) {
  const words = wordsOf(text)
  if (words.length === 0) return true
  const typed = withoutSmallWords(words).length > 0 ? [] : [words]
  return hasEvery(
    [
      proposal.title,
      ...proposal.heardAs.map(bill => bill.title),
      ...proposal.numbers
    ].join(" "),
    [...typed, ...lookedFor(words)]
  )
}

/** Of the bills a proposal was heard as, the first whose title has the
 * search's words where the proposal's own name does not: why it is in the
 * results. */
export function matchedAs(proposal: Proposal, text: string) {
  const lists = lookedFor(wordsOf(text))
  if (lists.length === 0) return null
  if (hasEvery(proposal.title, lists)) return null
  return proposal.heardAs.find(bill => hasEvery(bill.title, lists)) ?? null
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
    petition: 0,
    aside: 0
  }
  for (const proposal of proposals) counts[standingOfProposal(proposal)]++
  return counts
}
