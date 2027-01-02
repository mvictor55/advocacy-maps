import type { CarrierNow } from "./ending"
import type { Carried, Carrier, Check } from "./types"

/**
 * What happened to a proposal in a bill that carries it: for the top of its
 * page and for the alerts. It is read from two things, how far the carrier got
 * (ending.ts) and which of its texts have the proposal (carried.ts). Neither
 * changes the official status of the proposal's own bills.
 */

/** How much of a proposal one of a carrier's texts has. */
export type Share = {
  /** The carrier's text. */
  version: string
  /** The proposal's bill that was compared. Null for a proposal that was read
   * from the carrier itself, which has the whole of it. */
  bill: string | null
  /** Its sections that have a match, of those that count. */
  found: number
  of: number
  differs: string
  values: Carried["values"]
  /** Set where AI was asked about the match (Carried). */
  byAi?: true
}

export type Happened = {
  /**
   * - `law`, `inPart`: the carrier became law with the proposal in its final
   *   text; `inPart` where the Governor vetoed parts of it.
   * - `agreed`: it is in the final text, which isn't law yet.
   * - `passedBoth`, `passedHouse`, `passedSenate`: the chambers whose versions
   *   have it passed them.
   * - `posted`: no chamber has passed it yet.
   * - `leftOut`: a version had it and the final text doesn't.
   * - `unread`: the carrier became law, and its final text hasn't been compared
   *   yet.
   * - `died`: the session ended first.
   */
  how:
    | "law"
    | "inPart"
    | "agreed"
    | "passedBoth"
    | "passedHouse"
    | "passedSenate"
    | "posted"
    | "leftOut"
    | "unread"
    | "died"
  /** What it is told of: how much of the proposal is there, and where. For
   * `leftOut` and `died`, the version that had the most of it. */
  share: Share
  /** Every text that has some of it, in the order the carrier went. */
  shares: Share[]
  /** The day it became law. */
  date: string | null
  act: string | null
}

export const isWhole = ({ found, of }: Pick<Share, "found" | "of">) =>
  found === of

const differ = ({ differs, values }: Pick<Share, "differs" | "values">) =>
  !!differs || values.length > 0

/** What each of a carrier's texts has of a proposal, by its bills: for each,
 * the bill that has the most of its own sections there. */
export function sharesOf(
  { versions, final }: Pick<Carrier, "versions" | "final">,
  carried: readonly Carried[],
  bills: readonly string[]
): Share[] {
  return [...versions, ...(final ? [final] : [])].flatMap(({ bill: version }) =>
    carried
      .filter(match => match.version === version && bills.includes(match.bill))
      .map(({ bill, sections, of, differs, values, byAi }) => ({
        version,
        bill,
        found: sections.length,
        of,
        differs,
        values,
        ...(byAi ? { byAi } : {})
      }))
      .sort(
        (a, b) =>
          b.found / b.of - a.found / a.of ||
          // The one that says the same, where two are wholly there.
          Number(differ(a)) - Number(differ(b)) ||
          b.found - a.found
      )
      .slice(0, 1)
  )
}

/** How one of a carrier's texts differs from the proposal's bills. */
export type Differs = {
  version: string
  /** In words, by AI. */
  says: string[]
  /** The dates, amounts, percentages and lengths of time that differ from one
   * of its bills, by fixed rule. */
  values: { bill: string; list: Carried["values"] }[]
}

/** What differs from each bill, with a first sentence that several share said
 * once: most often it is what the carrier says, and the rest what each bill
 * did. */
function sayOnce(all: readonly string[]): string[] {
  const rest = new Map<string, Set<string>>()
  for (const says of all) {
    const end = says.search(/\. (?=[A-Z])/)
    const [first, more] =
      end < 0 ? [says, ""] : [says.slice(0, end + 1), says.slice(end + 2)]
    rest.set(first, (rest.get(first) ?? new Set()).add(more))
  }
  return Array.from(rest, ([first, more]) =>
    [first, ...Array.from(more).filter(Boolean)].join(" ")
  )
}

/** How a carrier's texts differ from the proposal's bills; only the final
 * text's, once there is one. */
export function differsFrom(
  { versions, final }: Pick<Carrier, "versions" | "final">,
  carried: readonly Carried[],
  bills: readonly string[]
): Differs[] {
  return (final ? [final] : versions).flatMap(({ bill: version }) => {
    const own = carried.filter(
      one => one.version === version && bills.includes(one.bill)
    )
    const says = sayOnce(own.map(({ differs }) => differs).filter(Boolean))
    const values = own.flatMap(({ bill, values }) =>
      values.length > 0 ? [{ bill, list: values }] : []
    )
    return says.length + values.length > 0 ? [{ version, says, values }] : []
  })
}

/** What happened to a proposal, from the texts that have it; null where none
 * does. */
export function happenedTo(
  shares: Share[],
  { final }: Pick<Carrier, "final">,
  { ending, texts }: CarrierNow
): Happened | null {
  if (shares.length === 0) return null
  const last = final && shares.find(({ version }) => version === final.bill)
  const most = [...shares]
    .filter(({ version }) => version !== final?.bill)
    .sort((a, b) => b.found / b.of - a.found / a.of)[0]
  const told = (
    how: Happened["how"],
    share: Share,
    { date = null, act = null }: Partial<Pick<Happened, "date" | "act">> = {}
  ): Happened => ({ how, share, shares, date, act })

  if (final && !last) return told("leftOut", most)
  if (ending.how === "died") return told("died", last || most)
  if (last)
    return ending.how === "undecided"
      ? told("agreed", last)
      : told(ending.how, last, ending)
  if (ending.how !== "undecided") return told("unread", most, ending)
  const passed = shares.filter(
    ({ version }) => texts.find(text => text.bill === version)?.passed
  )
  const branches = new Set(
    passed.map(
      ({ version }) => texts.find(text => text.bill === version)!.branch
    )
  )
  return branches.size > 1
    ? told("passedBoth", most)
    : branches.has("House")
    ? told("passedHouse", passed[0])
    : branches.has("Senate")
    ? told("passedSenate", passed[0])
    : told("posted", most)
}

/** Whether a person has checked what is said of a proposal: each bill of it
 * that is named, in each text. */
export const isChecked = (
  shares: readonly Share[],
  checks: readonly Check[]
): boolean =>
  shares.every(({ bill, version }) =>
    checks.some(
      check => check.holds && check.bill === bill && check.version === version
    )
  )
