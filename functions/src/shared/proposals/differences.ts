/**
 * How the bills of one proposal differ, for the table on its page
 * ("Differences across bills"). Bills stay together where they would do the same
 * thing with other logistics, so a reader needs to see which bill says what.
 *
 * AI writes them from the bills' texts, as llm/same_proposal_guide.md says, and
 * nobody has checked them. This session's are in 194/differences.ts. For a later
 * one the daily check (llm/same_proposal.py) stores them in
 * generalCourts/{court}/proposalDifferences, by the proposal's first bill.
 */

/** One column of the table: what differs, in a few words, and what each bill
 * says on it, by its number. */
export type Difference = {
  what: string
  says: Readonly<Record<string, string>>
}

const FILES: Readonly<
  Record<number, () => Promise<{ default: readonly (readonly Difference[])[] }>>
> = {
  194: () => import("./194/differences")
}

/**
 * Those that tell some bills apart. A proposal can have lost a bill since its
 * texts were read: a difference the rest don't have is left out. One that gained
 * a bill has none until its texts are read again, since the table would say
 * nothing of the new one.
 */
export const differencesAmong = (
  differences: readonly Difference[],
  bills: readonly string[]
): Difference[] =>
  differences.flatMap(({ what, says }) => {
    const own = bills.map(bill => says[bill])
    return own.every(Boolean) && new Set(own).size > 1
      ? [
          {
            what,
            says: Object.fromEntries(bills.map((bill, i) => [bill, own[i]]))
          }
        ]
      : []
  })

/** How the bills of a proposal differ, where that is saved here; none for a
 * session that is not. */
export async function savedDifferences(
  court: number,
  bills: readonly string[]
): Promise<Difference[]> {
  const saved = (await FILES[court]?.())?.default ?? []
  const own = saved.find(each => bills.some(bill => bill in each[0].says))
  return differencesAmong(own ?? [], bills)
}
