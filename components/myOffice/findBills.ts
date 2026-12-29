import { listBills, query } from "components/getStarted/hearings"

export type FoundBill = {
  number: string
  title: string
  primarySponsor?: string
}

const SHOWN = 10
/** How many of the bills a member filed are listed before anything is typed. */
export const RECENT = 8

/** The bills of a session that a number or some words find, in the site's own
 * bill search: by number and title first, then by MAPLE's summaries. */
export async function findBills(
  court: number,
  words: string
): Promise<FoundBill[]> {
  const [result] = await query<FoundBill>([
    {
      collection: "bills",
      q: words.slice(0, 200),
      query_by: "numberVariants,title,summary",
      query_by_weights: "8,4,1",
      filter_by: `court:=${court}`,
      include_fields: "number,title,primarySponsor",
      drop_tokens_threshold: 0,
      min_len_1typo: 6,
      per_page: SHOWN
    }
  ])
  return (result.hits ?? []).map(hit => hit.document)
}

/** Bills by their ids, in the order asked for. */
export async function billsOf(
  court: number,
  ids: string[]
): Promise<FoundBill[]> {
  const { bills } = await listBills(court, ids)
  return ids.flatMap(id => bills.find(bill => bill.number === id) ?? [])
}
