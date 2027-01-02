import {
  AmendmentFile,
  listName,
  readListName,
  Branch
} from "../../functions/src/shared/amendments"
import { flags } from "../featureFlags"

/**
 * The amendments filed to a session's bills, for the pages. Server only: the
 * file is not sent to the browser, only the list a reader opens
 * (pages/api/amendments). docs/amendments.md says where it comes from.
 */
const FILES: Record<number, () => Promise<{ default: AmendmentFile }>> = {
  194: () => import("./194.json") as Promise<{ default: AmendmentFile }>
}

const readFile = async (court: number): Promise<AmendmentFile | null> =>
  flags().amendments ? (await FILES[court]?.())?.default ?? null : null

/** A list of amendments, as a bill's page names it. */
export type AmendmentList = { bill: string; branch: Branch; count: number }

/** What a bill's page has of amendments. */
export type BillAmendments = {
  /** Its own, or those filed to another number it had in that chamber. */
  lists: AmendmentList[]
  /** Those of another text of it. */
  links: AmendmentList[]
}

/** The lists a bill's page shows and links to; null where there are none. */
export async function loadBillAmendments(
  court: number,
  bill: string
): Promise<BillAmendments | null> {
  const file = await readFile(court)
  if (!file) return null
  const { lists, links } = file.shown[bill] ?? {
    lists: (["House", "Senate"] as const)
      .map(branch => listName({ bill, branch }))
      .filter(name => file.lists[name]),
    links: []
  }
  const named = (name: string) => ({
    ...readListName(name),
    count: file.lists[name]?.length ?? 0
  })
  return lists.length + links.length > 0
    ? { lists: lists.map(named), links: links.map(named) }
    : null
}

/** One list, a line for each amendment (facts.ts); null where there is none. */
export const loadAmendmentList = async (
  court: number,
  key: { bill: string; branch: Branch }
): Promise<string[] | null> =>
  (await readFile(court))?.lists[listName(key)] ?? null
