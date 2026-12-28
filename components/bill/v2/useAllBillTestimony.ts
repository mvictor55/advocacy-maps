import { Testimony } from "components/db"
import { nullableQuery } from "components/db/common"
import { firestore } from "components/firebase"
import {
  collectionGroup,
  getDocs,
  limit,
  orderBy,
  startAfter,
  where
} from "firebase/firestore"
import { useAsync } from "react-async-hook"

/** How many testimonies one read fetches. */
export const PAGE = 100
/** The most the page loads for filtering and grouping in the browser. */
export const MAX_TESTIMONY = 1000

/**
 * The bill's published testimony, newest first, in pages of `PAGE` up to
 * `max`, cosigns included. The query is the one
 * `usePublishedTestimonyListing` runs for a bill (no new index), repeated
 * page by page.
 */
export async function fetchBillTestimony(
  court: number,
  billId: string,
  max = MAX_TESTIMONY
): Promise<Testimony[]> {
  const all: Testimony[] = []
  let after: unknown = null
  while (all.length < max) {
    const snapshot = await getDocs(
      nullableQuery(
        collectionGroup(firestore, "publishedTestimony"),
        where("billId", "==", billId),
        where("ballotQuestionId", "==", null),
        where("conferenceId", "==", null),
        where("court", "==", court),
        orderBy("publishedAt", "desc"),
        limit(Math.min(PAGE, max - all.length)),
        after !== null && startAfter(after)
      )
    )
    const page = snapshot.docs.map(d => d.data() as Testimony)
    all.push(...page)
    if (page.length < PAGE) break
    after = page[page.length - 1].publishedAt
  }
  return all
}

/** The bill's testimony as the page has read it: `testimony` is undefined
 * until it has loaded, and where it can't be. */
export type BillTestimony = {
  testimony: Testimony[] | undefined
  loading: boolean
  error: Error | undefined
}

/**
 * Loads the bill's testimony once for the whole page. Every count the page
 * shows is of what is loaded here: the counts kept on the bill can hold
 * testimony the page doesn't list, such as a ballot question's.
 */
export function useAllBillTestimony(
  court: number,
  billId: string
): BillTestimony {
  const { result, loading, error } = useAsync(fetchBillTestimony, [
    court,
    billId
  ])
  return { testimony: result, loading, error }
}
